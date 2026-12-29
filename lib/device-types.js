/** MOVA product-family detection. Detection is intentionally separate from control adapters. */
const FAMILIES = [
  { id: 'vacuum', pattern: /(?:mova|dreame)\.vacuum\./i, label: 'Robot vacuum / Saugroboter', adapter: 'vacuum' },
  { id: 'mower', pattern: /(?:mova|dreame)\.mower\./i, label: 'Robot lawn mower / Mähroboter', adapter: null },
  { id: 'pool', pattern: /(?:mova|dreame)\.(?:pool|poolcleaner)\./i, label: 'Pool cleaner / Poolroboter', adapter: null },
  { id: 'window', pattern: /(?:mova|dreame)\.(?:window|windowcleaner)\./i, label: 'Window cleaner / Fensterreinigungsroboter', adapter: null },
  { id: 'wetdry', pattern: /(?:mova|dreame)\.(?:wetdry|wet_dry|floorwasher)\./i, label: 'Wet/dry cleaner / Nass-Trockensauger', adapter: null },
  { id: 'air', pattern: /(?:mova|dreame)\.(?:air|airpurifier)\./i, label: 'Air care / Luftpflege', adapter: null },
  { id: 'kitchen', pattern: /(?:mova|dreame)\.(?:kitchen|airfryer)\./i, label: 'Kitchen appliance / Küchengerät', adapter: null },
  { id: 'garden', pattern: /(?:mova|dreame)\.(?:garden|tool|solar)\./i, label: 'Garden, tool or energy device / Garten-, Werkzeug- oder Energiegerät', adapter: null },
];

export function classifyDevice(device) {
  const model = String(device?.model ?? device?.deviceInfo?.model ?? '');
  const family = FAMILIES.find((item) => item.pattern.test(model));
  return family ? { ...family, model } : { id: 'unknown', label: 'Unclassified MOVA device / Nicht klassifiziertes MOVA-Gerät', adapter: null, model };
}

export function summarizeDevices(devices) {
  return devices.map((device) => ({ device, classification: classifyDevice(device) }));
}
