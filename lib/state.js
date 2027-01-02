export const KEYS = [
  '2.1', '2.2', '3.1', '3.2', '4.4', '4.5', '4.12', '4.48',
  '7.1', '9.2', '10.2', '11.1', '16.1', '15.5', '4.25',
];

const CLEANING = new Set([1, 7, 11, 12, 15, 25, 27, 37, 38, 96, 97, 101]);
const PAUSED = new Set([3, 21, 95, 102]);
const DOCKED = new Set([6, 8, 9, 13, 22, 24, 30, 35, 36]);

const num = (v) => (v === undefined || v === null || (typeof v === 'string' && v.trim() === '') || !Number.isFinite(Number(v)) ? undefined : Number(v));
const bool = (v) => (v === undefined || v === null || (typeof v === 'string' && v.trim() === '') ? undefined : v === true || v === 1 || v === '1' || v === 'true');
const present = (v) => v !== undefined && v !== null && !(typeof v === 'string' && v.trim() === '');

export function parseShortcuts(raw) {
  try {
    return JSON.parse(raw)
      .map((s) => ({
        id: Number(s.id),
        name: Buffer.from(s.name, 'base64')
          .toString('utf8')
          .replace(/[^\p{L}\p{N} '.,-]/gu, ' ')
          .replace(/\s+/g, ' ')
          .trim(),
      }))
      .filter((s) => Number.isInteger(s.id) && s.name);
  } catch {
    return undefined;
  }
}

export function parseState(p) {
  const state = num(p['2.1']);
  const error = num(p['2.2']);
  const charging = num(p['3.2']);
  return {
    state,
    cleaning: CLEANING.has(state),
    paused: PAUSED.has(state),
    docked: DOCKED.has(state) || charging === 1 || charging === 3,
    charging: charging === 1,
    fault: state === 4,
    errorCode: error,
    battery: num(p['3.1']),
    suction: num(p['4.4']),
    water: num(p['4.5']),
    carpetBoost: bool(p['4.12']),
    childLock: bool(p['7.1']),
    shortcuts: p['4.48'] === undefined ? undefined : parseShortcuts(p['4.48']),
    reported: {
      empty: present(p['15.5']),
      wash: present(p['4.25']),
      water: present(p['4.5']),
      carpetBoost: present(p['4.12']),
      childLock: present(p['7.1']),
      main: present(p['9.2']),
      side: present(p['10.2']),
      filter: present(p['11.1']),
      sensor: present(p['16.1']),
    },
    consumables: {
      main: num(p['9.2']),
      side: num(p['10.2']),
      filter: num(p['11.1']),
      sensor: num(p['16.1']),
    },
  };
}
