import { MovaCloud, AuthError } from './cloud.js';
import { VacuumAccessory } from './accessory.js';
import { TEXTS } from './texts.js';
import { summarizeDevices } from './device-types.js';

export const PLUGIN_NAME = 'homebridge-mova-ultra';
export const PLATFORM_NAME = 'MovaUltra';

export class MovaPlatform {
  constructor(log, config, api) {
    this.log = log;
    this.config = config ?? {};
    this.api = api;
    this.t = TEXTS[this.config.language] ?? TEXTS.de;
    this.cached = new Map();
    this.cachedMatter = new Map();
    this.matterRegistered = new Set();
    this.vacuums = new Map();
    this.detected = new Map();
    this.interval = Math.max(15, Number(this.config.pollInterval) || 30) * 1000;
    api.on('didFinishLaunching', () => this.start());
    api.on('shutdown', () => {
      this.stopped = true;
      clearTimeout(this.timer);
    });
  }

  configureAccessory(accessory) {
    this.cached.set(accessory.UUID, accessory);
  }

  configureMatterAccessory(accessory) {
    this.cachedMatter.set(accessory.UUID, accessory);
  }

  async start() {
    const { username, password, country, language } = this.config;
    if (!username || !password) return this.log.warn(this.t.missing);
    this.cloud ??= new MovaCloud({ username, password, country: country || 'eu', language: language || 'de' });
    await this.poll();
  }

  async poll() {
    if (this.stopped) return;
    clearTimeout(this.timer);
    if (this.running) return;
    this.running = true;
    try {
      const all = await this.cloud.devices();
      const devices = all.filter((d) => !this.config.deviceId || String(d.did) === String(this.config.deviceId));
      const classified = summarizeDevices(devices);
      this.detected.clear();
      for (const item of classified) {
        this.detected.set(String(item.device.did), item.classification);
        if (item.classification.adapter !== 'vacuum') {
          const name = item.device.customName || item.device.deviceInfo?.displayName || item.classification.label;
          this.log.debug(`${this.t.detected}: ${name} (${item.classification.model || 'model unknown'}) — ${item.classification.label}; ${this.t.adapterMissing}`);
        }
      }
      const vacuums = classified.filter((item) => item.classification.adapter === 'vacuum').map((item) => item.device);
      if (!vacuums.length && !this.warnedEmpty) {
        this.warnedEmpty = true;
        this.log.warn(this.t.noDevice);
        if (devices.length) this.log.info(`${this.t.detected}: ${devices.length} MOVA device(s), ${vacuums.length} ${this.t.vacuumAdapter(vacuums.length)}`);
      }
      const activeVacuums = vacuums.map((device) => this.vacuum(device));
      await this.registerMatterAccessories(activeVacuums);
      for (const vacuum of activeVacuums) await vacuum.refresh(vacuum.device.online);
    } catch (error) {
      if (error instanceof AuthError) {
        this.log.error(`${this.t.badLogin} (${error.message})`);
        this.stopped = true;
        for (const v of this.vacuums.values()) { v.failures = 2; v.fail(this.t.offline); }
      } else {
        const level = this.vacuums.size || this.warnedCloud ? 'debug' : 'warn';
        this.warnedCloud = true;
        this.log[level](`${this.t.poll}: ${error.message}`);
        for (const v of this.vacuums.values()) v.fail(`${this.t.poll}: ${error.message}`);
      }
    } finally {
      this.running = false;
      this.schedule(this.interval);
    }
  }

  async registerMatterAccessories(vacuums) {
    const matter = this.api.matter;
    if (!matter?.deviceTypes?.RoboticVacuumCleaner || typeof matter.registerPlatformAccessories !== 'function') return;

    const accessories = vacuums
      .map((vacuum) => vacuum.createMatterAccessory(this.cachedMatter.get(vacuum.matterUUID)))
      .filter(Boolean);
    const pending = accessories.filter((accessory) => !this.matterRegistered.has(accessory.UUID));
    if (!pending.length) return;

    try {
      await matter.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, pending);
      for (const accessory of pending) {
        this.matterRegistered.add(accessory.UUID);
        this.cachedMatter.set(accessory.UUID, accessory);
      }
      this.log.info('Matter: ' + pending.length + ' MOVA robot vacuum(s) registered');
    } catch (error) {
      this.log.warn('Matter registration failed: ' + error.message);
    }
  }

  schedule(delay) {
    if (this.stopped) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.poll(), delay);
  }

  pollSoon() {
    this.schedule(4000);
  }

  vacuum(device) {
    const uuid = this.api.hap.uuid.generate(`mova-ultra:${device.did}`);
    let vacuum = this.vacuums.get(uuid);
    if (vacuum) {
      vacuum.device = device;
      return vacuum;
    }
    let accessory = this.cached.get(uuid);
    const isNew = !accessory;
    const name = device.customName || device.deviceInfo?.displayName || 'MOVA';
    accessory ??= new this.api.platformAccessory(name, uuid);
    vacuum = new VacuumAccessory(this, accessory, device);
    this.vacuums.set(uuid, vacuum);
    if (isNew) this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
    this.log.info(`${this.t.found}: ${name} (${device.model})`);
    return vacuum;
  }
}
