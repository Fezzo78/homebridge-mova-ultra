import { KEYS, parseState } from './state.js';
import { AuthError } from './cloud.js';
import { createMatterVacuumAccessory, getMatterVacuumState } from './matter.js';

export class VacuumAccessory {
  constructor(platform, accessory, device) {
    Object.assign(this, { platform, accessory, device });
    this.state = null;
    this.failures = 0;
    this.matterUUID = platform.api.hap.uuid.generate('mova-ultra:matter:' + device.did);
    const { Service, Characteristic: C } = platform.api.hap;
    this.C = C;
    const t = platform.t;
    const options = platform.config;

    accessory.getService(Service.AccessoryInformation)
      .setCharacteristic(C.Manufacturer, 'MOVA')
      .setCharacteristic(C.Model, device.model || 'MOVA')
      .setCharacteristic(C.SerialNumber, String(device.sn || device.did));

    this.wanted = new Set();
    this.clean = this.service(Service.Switch, t.clean, 'clean');
    this.bind(this.clean, C.On, () => this.state.cleaning, (on) =>
      this.run(on ? [2, 1] : [3, 1]));
    this.pause = this.service(Service.Switch, t.pause, 'pause');
    this.bind(this.pause, C.On, () => this.state.paused, async (on) => {
      // Nur fortsetzen, wenn wirklich pausiert ist (z. B. Szene „Alles aus“)
      if (!on && !this.state?.paused) return;
      await this.run(on ? [2, 2] : [2, 1]);
      if (this.state) this.state.paused = on;
    });

    this.button(t.dock, 'dock', () => this.run([3, 1]));
    this.button(t.locate, 'locate', () => this.run([7, 1]));
    this.battery = this.service(Service.Battery, t.battery, 'battery');
    this.bind(this.battery, C.BatteryLevel, () => this.state.battery);
    this.bind(this.battery, C.ChargingState, () => (this.state.charging ? 1 : 0));
    this.bind(this.battery, C.StatusLowBattery, () => this.state.battery === undefined ? undefined : (this.state.battery <= 15 ? 1 : 0));

    this.docked = this.service(Service.OccupancySensor, t.docked, 'docked');
    this.bind(this.docked, C.OccupancyDetected, () => (this.state.docked ? 1 : 0));
    this.fault = this.service(Service.ContactSensor, t.fault, 'fault');
    this.bind(this.fault, C.ContactSensorState, () => (this.state.fault ? 1 : 0));

    if (options.suctionControl !== false) {
      this.suction = this.service(Service.Fanv2, t.suction, 'suction');
      this.bind(this.suction, C.Active, () => 1, () => {});
      this.suction.getCharacteristic(C.RotationSpeed).setProps({ minStep: 25 });
      this.bind(this.suction, C.RotationSpeed, () => this.state.suction === undefined ? undefined : (this.state.suction + 1) * 25, async (speed) => {
        if (speed > 0) await this.command(() => platform.cloud.set(this.device, 4, 4, Math.ceil(speed / 25) - 1));
      });
    }

    // Station buttons, optional controls and consumables only exist if reported (V70: station always).
    this.features = new Set();
    const v70 = /\.r5979/.test(device.model ?? '') ? ['empty', 'wash'] : [];
    for (const name of [...v70, ...(accessory.context.features ?? [])]) this.addFeature(name);

    // Keep cached shortcut switches until the cloud has told us the current list.
    this.shortcuts = new Map();
    if (options.shortcuts !== false) {
      for (const s of accessory.context.shortcuts ?? []) this.addShortcut(s);
    }

    for (const service of [...accessory.services]) {
      if (service.UUID !== Service.AccessoryInformation.UUID && !this.wanted.has(service)) {
        accessory.removeService(service);
      }
    }
  }

  // Names are only set when a service is created, so renaming in the Home app survives restarts.
  service(type, name, subtype) {
    let service = this.accessory.getServiceById(type, subtype);
    if (!service) {
      const C = this.platform.api.hap.Characteristic;
      service = this.accessory.addService(type, name, subtype);
      if (C.ConfiguredName) {
        service.addOptionalCharacteristic(C.ConfiguredName);
        service.setCharacteristic(C.ConfiguredName, name);
      }
    }
    this.wanted.add(service);
    return service;
  }

  createMatterAccessory(cached) {
    return createMatterVacuumAccessory({
      api: this.platform.api,
      device: this.device,
      cached,
      start: () => this.run([2, 1]),
      pause: () => this.run([2, 2]),
      resume: () => this.run([2, 1]),
      dock: () => this.run([3, 1]),
    });
  }

  async updateMatterState() {
    const matter = this.platform.api.matter;
    if (!matter || !this.platform.matterRegistered?.has(this.matterUUID) || !this.state) return;
    const values = getMatterVacuumState(this.state);
    await Promise.all([
      matter.updateAccessoryState(this.matterUUID, 'rvcRunMode', values.runMode),
      matter.updateAccessoryState(this.matterUUID, 'rvcOperationalState', values.operationalState),
    ]);
  }

  noResponse() {
    const { hap } = this.platform.api;
    return new hap.HapStatusError(hap.HAPStatus.SERVICE_COMMUNICATION_FAILURE);
  }

  bind(service, type, get, set) {
    const characteristic = service.getCharacteristic(type).onGet(() => {
      if (!this.state) throw this.noResponse();
      const value = get();
      if (value === undefined || value === null) throw this.noResponse();
      return value;
    });
    if (set) characteristic.onSet(set);
    (service.bindings ??= new Map()).set(type, get);
  }

  button(name, subtype, press) {
    const { Service } = this.platform.api.hap;
    const service = this.service(Service.Switch, name, subtype);
    service.getCharacteristic(this.C.On)
      .onGet(() => {
        if (!this.state) throw this.noResponse();
        return false;
      })
      .onSet(async (on) => {
        if (!on) return;
        const reset = () => setTimeout(() => service.updateCharacteristic(this.C.On, false), 1000).unref?.();
        try {
          await press();
        } finally {
          reset();
        }
      });
    return service;
  }

  addFeature(name) {
    if (this.features.has(name)) return false;
    const { Service } = this.platform.api.hap;
    const { C } = this;
    const { t, config, cloud } = this.platform;

    if (name === 'empty' || name === 'wash') {
      if (config[name === 'empty' ? 'autoEmptyButton' : 'mopWashButton'] === false) return false;
      if (name === 'empty') this.button(t.empty, 'empty', () => this.run([15, 1]));
      else this.button(t.wash, 'wash', () => this.run([4, 4], [{ piid: 10, value: '2,1' }]));
    } else if (name === 'water') {
      if (config.waterControl === false) return false;
      const water = this.service(Service.Fanv2, t.water, 'water');
      this.bind(water, C.Active, () => 1, () => {});
      water.getCharacteristic(C.RotationSpeed).setProps({ minStep: 33 });
      this.bind(water, C.RotationSpeed, () => this.state.water === undefined ? undefined : Math.min(100, (this.state.water + 1) * 33), async (speed) => {
        if (speed > 0) {
          const level = Math.min(2, Math.max(0, Math.round(speed / 33) - 1));
          await this.command(() => cloud.set(this.device, 4, 5, level));
        }
      });
    } else if (name === 'carpetBoost') {
      if (config.carpetBoost === false) return false;
      const sw = this.service(Service.Switch, t.carpetBoost, 'carpet-boost');
      this.bind(sw, C.On, () => Boolean(this.state.carpetBoost), (on) =>
        this.command(() => cloud.set(this.device, 4, 12, on ? 1 : 0)));
    } else if (name === 'childLock') {
      if (config.childLock === false) return false;
      const sw = this.service(Service.Switch, t.childLock, 'child-lock');
      this.bind(sw, C.On, () => Boolean(this.state.childLock), (on) =>
        this.command(() => cloud.set(this.device, 7, 1, on ? 1 : 0)));
    } else {
      if (config.consumables === false) return false;
      const service = this.service(Service.FilterMaintenance, t[name], `life-${name}`);
      this.bind(service, C.FilterChangeIndication, () => this.state.consumables[name] === undefined ? undefined : (this.state.consumables[name] <= 5 ? 1 : 0));
      this.bind(service, C.FilterLifeLevel, () => this.state.consumables[name]);
    }

    this.features.add(name);
    return true;
  }

  addShortcut({ id, name }) {
    const service = this.button(name, `shortcut-${id}`, () =>
      this.run([4, 1], [{ piid: 1, value: 25 }, { piid: 10, value: String(id) }]));
    this.shortcuts.set(id, service);
  }

  syncShortcuts(list) {
    if (!list || this.platform.config.shortcuts === false) return;
    for (const [id, service] of this.shortcuts) {
      if (!list.some((s) => s.id === id)) {
        this.accessory.removeService(service);
        this.shortcuts.delete(id);
      }
    }
    for (const s of list) if (!this.shortcuts.has(s.id)) this.addShortcut(s);
    if (JSON.stringify(this.accessory.context.shortcuts) !== JSON.stringify(list)) {
      this.accessory.context.shortcuts = list;
      this.platform.api.updatePlatformAccessories([this.accessory]);
    }
  }

  async command(task) {
    try {
      await task();
    } catch (error) {
      this.platform.log.warn(`${this.platform.t.command}: ${error.message}`);
      throw this.noResponse();
    }
    this.platform.pollSoon();
  }

  run([siid, aiid], input) {
    return this.command(() => this.platform.cloud.action(this.device, siid, aiid, input));
  }

  updateCharacteristics() {
    for (const service of this.accessory.services) {
      for (const [type, get] of service.bindings ?? []) {
        const value = get();
        if (value !== undefined && value !== null) service.updateCharacteristic(type, value);
      }
    }
  }

  update(properties, online) {
    if (online === false || properties['2.1'] === undefined) return this.fail(this.platform.t.offline);
    const state = parseState(properties);
    if (state.fault && !this.state?.fault) this.platform.log.warn(`${this.platform.t.error} ${state.errorCode}`);
    for (const key of Object.keys(state.consumables)) state.consumables[key] ??= this.state?.consumables[key];
    this.state = state;
    const added = Object.entries(state.reported).filter(([name, seen]) => seen && this.addFeature(name));
    if (added.length) {
      this.accessory.context.features = [...this.features];
      this.platform.api.updatePlatformAccessories([this.accessory]);
    }
    this.failures = 0;
    this.warned = false;
    this.syncShortcuts(state.shortcuts);
    this.updateCharacteristics();
    this.updateMatterState().catch((error) => this.platform.log.debug('Matter state update failed: ' + error.message));
  }

  /** After three failed polls the values are stale: show "No Response". */
  fail(reason) {
    if (++this.failures < 3) return;
    this.state = null;
    if (!this.warned) this.platform.log.warn(reason);
    this.warned = true;
    for (const service of this.accessory.services) {
      for (const [type] of service.bindings ?? []) service.getCharacteristic(type).updateValue(this.noResponse());
    }
  }

  async refresh(online) {
    try {
      this.update(await this.platform.cloud.properties(this.device, KEYS), online);
    } catch (error) {
      if (error instanceof AuthError) throw error;
      this.fail(`${this.platform.t.poll}: ${error.message}`);
    }
  }
}
