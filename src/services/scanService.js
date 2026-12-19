import { api } from './api.js';

const path = 'nutrition/scans/';

/** @param {AbortSignal} [signal] */
export async function getScans(signal) {
  return (await api.get(path, { signal })).data;
}

/** @param {string} barcode @param {Record<string,string>} [manual] @param {AbortSignal} [signal] */
export async function scanProduct(barcode, manual, signal) {
  return (await api.post(path, { barcode, manual }, { signal })).data;
}
