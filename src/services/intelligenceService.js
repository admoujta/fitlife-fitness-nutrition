import { api } from './api.js';

const threads = 'ai/conversations/';
const vision = 'ai/vision/';
const deadline = { timeout: 35000 };

/** @param {boolean} photos @param {AbortSignal} signal */
export async function loadSpace(photos, signal) {
  const [status, history] = await Promise.all([
    api.get('ai/status/', { signal }),
    api.get(photos ? vision : threads, { signal }),
  ]);
  return { ...status.data, history: history.data };
}
/** @param {number} id @param {number} [before] */
export const getMessages = async (id, before) =>
  (await api.get(threads + id + '/messages/', { params: { before } })).data;
/** @param {number} before */
export const previousAnalyses = async (before) => (await api.get(vision, { params: { before } })).data;
/** @param {number} id @param {boolean} photos */
export const forget = (id, photos) => api.delete((photos ? vision : threads) + id + '/');
/** @param {string} title */
export const newThread = async (title) => (await api.post(threads, { title })).data;
/** @param {number} id @param {string} content @param {string} language @param {boolean} share_context @param {boolean} consent */
export const askCoach = async (id, content, language, share_context, consent) =>
  (await api.post(threads + id + '/messages/', { content, language, share_context, consent }, deadline)).data;
/** @param {string} image @param {string} language @param {boolean} consent */
export const analyze = async (image, language, consent) =>
  (await api.post(vision, { image, language, consent }, deadline)).data;
/** @param {number} id @param {string} meal_type @param {Array<object>} items */
export const logAnalysis = async (id, meal_type, items) =>
  (await api.post(vision + id + '/confirm/', { confirm: true, meal_type, items })).data;
