// Minimal client for the MOVAhome cloud. No third-party dependencies.
// Protocol knowledge: Tasshack/dreame-vacuum and Gh0str1s3n/homebridge-mova (both MIT).
import { createCipheriv, createHash } from 'node:crypto';

const APP = {
  tenantId: '000002',
  authorization: 'Basic bW92YV9hcHA6VjdLb0NoTFc4dkhBQ3FHYg==', // public app client, not a user secret
  meta: 'cv=i_829',
  rlcKey: 'gigxlmqwZ]7oWZUF',
  salt: 'RAylYC%fmSKp7%Tq',
};

export class AuthError extends Error {}

/** The command route depends on the server the robot is bound to, e.g. "10000.mt.eu..." -> "-10000". */
export function commandPath(bindDomain) {
  const prefix = String(bindDomain ?? '').split('.')[0];
  return `/dreame-iot-com${/^\d+$/.test(prefix) ? `-${prefix}` : ''}/device/sendCommand`;
}

export class MovaCloud {
  constructor({ username, password, country = 'eu', language = 'de', fetchImpl = fetch }) {
    Object.assign(this, { username, password, country, language, fetch: fetchImpl });
    this.base = `https://${country}.iot.mova-tech.com:13267`;
    this.token = null;
    this.expires = 0;
    this.requestId = 0;
  }

  headers(contentType) {
    const cipher = createCipheriv('aes-128-ecb', APP.rlcKey, null);
    const region = this.country.toUpperCase();
    const rlc = cipher.update(`${this.country}|${this.language}|${region}`, 'utf8', 'hex') + cipher.final('hex');
    return {
      'user-agent': 'Dart/3.2 (dart:io)',
      'dreame-meta': APP.meta,
      'dreame-rlc': rlc,
      'tenant-id': APP.tenantId,
      authorization: APP.authorization,
      'content-type': contentType,
      'dreame-auth': this.token ? `bearer ${this.token}` : 'bearer',
    };
  }

  async http(path, body, contentType = 'application/json') {
    const response = await this.fetch(this.base + path, {
      method: 'POST',
      headers: this.headers(contentType),
      body,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => null);
    return { status: response.status, data };
  }

  login() {
    this.pending ??= this.doLogin().finally(() => { this.pending = null; });
    return this.pending;
  }

  async doLogin() {
    this.token = null;
    const form = new URLSearchParams({
      grant_type: 'password', scope: 'all', platform: 'IOS', type: 'account',
      username: this.username,
      password: createHash('md5').update(this.password + APP.salt).digest('hex'),
      country: this.country.toUpperCase(),
      lang: this.language,
    });
    const { status, data } = await this.http('/dreame-auth/oauth/token', form.toString(), 'application/x-www-form-urlencoded');
    if (status === 400 || status === 401 || status === 403) {
      throw new AuthError(`HTTP ${status}: ${data?.error_description ?? 'login rejected'}`);
    }
    if (!data?.access_token) throw new Error(`Login failed (HTTP ${status})`);
    this.token = data.access_token;
    this.expires = Date.now() + Math.max(60, (Number(data.expires_in) || 3600) - 60) * 1000;
  }

  async post(path, payload, retry = true) {
    if (!this.token || Date.now() >= this.expires) await this.login();
    const { status, data } = await this.http(path, JSON.stringify(payload));
    if (status === 401 && retry) {
      this.token = null;
      return this.post(path, payload, false);
    }
    if (status !== 200 || !data) throw new Error(`Cloud request failed (HTTP ${status})`);
    return data;
  }

  async devices() {
    const res = await this.post('/dreame-user-iot/iotuserbind/device/listV2',
      { sharedStatus: 1, current: 1, size: 100, lang: this.language, timestamp: Date.now() });
    const records = res?.data?.page?.records;
    if (!Array.isArray(records)) throw new Error('Cloud returned no device list');
    return records;
  }

  async command(device, method, params) {
    const id = ++this.requestId;
    const did = String(device.did);
    const res = await this.post(commandPath(device.bindDomain), { did, id, data: { did, id, method, params, from: 'XXXXXX' } });
    const result = res?.data?.result;
    if (res?.code !== 0 || result === undefined) {
      throw new Error(`Command not accepted (code ${res?.code}: ${res?.msg ?? 'robot not reachable'})`);
    }
    return result;
  }

  /** Returns {"siid.piid": value}. Falls back to the values cached in the cloud while the robot sleeps. */
  async properties(device, keys) {
    const did = String(device.did);
    const out = {};
    try {
      const params = keys.map((key) => {
        const [siid, piid] = key.split('.').map(Number);
        return { did, siid, piid };
      });
      // Devices only answer small batches reliably.
      for (let i = 0; i < params.length; i += 12) {
        for (const p of await this.command(device, 'get_properties', params.slice(i, i + 12))) {
          if (!p.code && p.value !== undefined) out[`${p.siid}.${p.piid}`] = p.value;
        }
      }
    } catch (error) {
      if (error instanceof AuthError) throw error;
      const res = await this.post('/dreame-user-iot/iotstatus/props', { did, keys: keys.join(',') });
      for (const p of Array.isArray(res?.data) ? res.data : []) {
        if (p.value !== undefined && p.value !== '') out[p.key] = p.value;
      }
    }
    return out;
  }

  async action(device, siid, aiid, input = []) {
    const result = await this.command(device, 'action', { did: String(device.did), siid, aiid, in: input });
    const code = (Array.isArray(result) ? result[0] : result)?.code;
    if (code !== undefined && code !== 0) throw new Error(`Robot rejected the command (code ${code})`);
  }

  async set(device, siid, piid, value) {
    const result = await this.command(device, 'set_properties', [{ did: String(device.did), siid, piid, value }]);
    const code = (Array.isArray(result) ? result[0] : result)?.code;
    if (code !== undefined && code !== 0) throw new Error(`Robot rejected the value (code ${code})`);
  }
}
