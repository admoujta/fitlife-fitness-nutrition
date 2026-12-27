import { api } from './api.js';

/** @param {number} days @param {string} end @param {AbortSignal} signal */
export async function getSleep(days, end, signal) {
  return (await api.get('sleep/', { params: { days, end }, signal })).data;
}

/** @param {string} date @param {{bedtime:string,wake_time:string,quality:number,awakenings:number,notes:string}} body */
export const saveSleep = (date, body, createOnly = false) =>
  api.put(`sleep/${date}/`, body, { headers: createOnly ? { 'If-None-Match': '*' } : {} });

/** @param {string} date */
export const removeSleep = (date) => api.delete(`sleep/${date}/`);
