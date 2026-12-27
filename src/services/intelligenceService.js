import { mealsChanged } from './mealEvents.js';
import { followJob } from './privateJob.js';
import { api } from './api.js';

/** @param {string | undefined} id */
const receipt = (id) => (id ? { request_id: id } : {});

const threads = 'ai/conversations/';
const vision = 'ai/vision/';
const deadline = { timeout: 35000 };
const localDeadline = { timeout: 100000 };

/** @param {boolean} photos @param {AbortSignal} signal */
export async function loadSpace(photos, signal) {
  const [status, history, plans] = await Promise.all([
    api.get('ai/status/', { signal }),
    api.get(photos ? vision : threads, { signal }),
    photos ? null : api.get(programs, { signal }),
  ]);
  return { ...status.data, history: history.data, programs: plans?.data ?? [] };
}
/** @param {number} id @param {number} [before] */
export const getMessages = async (id, before) =>
  (await api.get(threads + id + '/messages/', { params: { before } })).data;
/** @param {number} before */
export const previousAnalyses = async (before) => (await api.get(vision, { params: { before } })).data;
/** @param {number} id @param {boolean} photos */
export const forget = (id, photos) => api.delete((photos ? vision : threads) + id + '/');
/** @param {string} title @param {string} [requestId] */
export const newThread = async (title, requestId) =>
  (await api.post(threads, { title, ...receipt(requestId) })).data;
/** @param {number} id @param {string} content @param {string} language @param {boolean} share_context @param {boolean} consent @param {boolean} [google] @param {object|null} [plan] @param {boolean} [local] @param {string} [requestId] @param {import('./privateJob.js').Tracking} [track] */
export const askCoach = async (
  id,
  content,
  language,
  share_context,
  consent,
  google = false,
  plan = null,
  local = false,
  requestId,
  track,
) =>
  followJob(
    await api.post(
      threads + id + '/messages/',
      {
        content,
        language,
        share_context,
        consent,
        ...receipt(requestId),
        ...(track
          ? { private_mac: consent }
          : local
            ? { local_inference: consent }
            : google
              ? { google_paid: consent }
              : {}),
        ...((track || local || google) && plan ? { plan } : {}),
      },
      track ? { ...deadline, signal: track.signal } : local ? localDeadline : deadline,
    ),
    requestId,
    track,
    (path, options) => api.get(path, options),
  );
/** @param {string} image @param {string} language @param {boolean} consent @param {boolean} [google] @param {boolean} [local] @param {string} [requestId] @param {import('./privateJob.js').Tracking} [track] */
export const analyze = async (image, language, consent, google = false, local = false, requestId, track) =>
  followJob(
    await api.post(
      vision,
      {
        image,
        language,
        consent,
        ...receipt(requestId),
        ...(track
          ? { private_mac: consent }
          : local
            ? { local_inference: consent }
            : google
              ? { google_paid: consent }
              : {}),
      },
      track ? { ...deadline, signal: track.signal } : local ? localDeadline : deadline,
    ),
    requestId,
    track,
    (path, options) => api.get(path, options),
  );
/** @param {number} id @param {string} meal_type @param {Array<object>} items @param {string} [date] */
export async function logAnalysis(id, meal_type, items, date) {
  try {
    const result = await api.post(vision + id + '/confirm/', {
      confirm: true,
      meal_type,
      items,
      ...(date ? { date } : {}),
    });
    mealsChanged();
    return result.data;
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && error.status === 409) mealsChanged();
    throw error;
  }
}

export const getDemoPhoto = async () => (await api.get(vision + 'sample/')).data.image;

/** @param {number} id @param {string} prompt @param {string} language @param {boolean} consent @param {string} [requestId] */
export const demoCoach = async (id, prompt, language, consent, requestId) =>
  (
    await api.post(
      threads + id + '/messages/',
      { prompt, language, consent, google_demo: consent, ...receipt(requestId) },
      deadline,
    )
  ).data;

/** @param {string} language @param {boolean} consent @param {string} [requestId] */
export const demoVision = async (language, consent, requestId) =>
  (
    await api.post(
      vision,
      { sample: 'apple', language, consent, google_demo: consent, ...receipt(requestId) },
      deadline,
    )
  ).data;

const programs = 'ai/programs/';
/** @param {number} message @param {string[]} dates */
export const scheduleProgram = async (message, dates) =>
  (await api.post(programs, { message, dates, confirm: true })).data;
/** @param {number} id */
export const removeProgram = (id) => api.delete(programs + id + '/');
/** @param {number} id */
export const startPlanned = async (id) =>
  (await api.post('ai/sessions/' + id + '/start/', { confirm: true })).data;
