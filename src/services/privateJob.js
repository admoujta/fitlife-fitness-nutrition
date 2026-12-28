import { ApiError } from './apiErrors.js';

/**
 * @typedef {{signal: AbortSignal, update: (state: string) => void}} Tracking
 * @typedef {{status: number, data: any}} Reply
 */

/** @param {number} milliseconds @param {AbortSignal} signal */
function delay(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', cancel);
      resolve(undefined);
    }, milliseconds);
    function cancel() {
      clearTimeout(timer);
      reject(new ApiError('cancelled', 'Polling interrupted'));
    }
    if (signal.aborted) cancel();
    else signal.addEventListener('abort', cancel, { once: true });
  });
}

/**
 * Only poll an explicitly accepted task. Never repeat the POST on a transport error.
 * @param {Reply} initial
 * @param {string | undefined} id
 * @param {Tracking | undefined} track
 * @param {(path: string, options: {signal: AbortSignal, timeout: number}) => Promise<Reply>} read
 * @param {typeof delay} [pause]
 */
export async function followJob(initial, id, track, read, pause = delay) {
  let reply = initial;
  if (!track) return reply.data;
  const end = Date.now() + 245000;
  let interval = 1200;
  while (reply.status === 202) {
    if (!id || reply.data?.request_id !== id || !['queued', 'running'].includes(reply.data.state))
      throw new ApiError('invalid_response', 'Invalid task receipt');
    track.update(reply.data.state);
    await pause(interval, track.signal);
    if (Date.now() >= end) throw new ApiError('timeout', 'Task expired', 504);
    reply = await read('ai/jobs/' + encodeURIComponent(id) + '/', { signal: track.signal, timeout: 15000 });
    interval = Math.min(4500, interval + 600);
  }
  if (reply.data?.state === 'failed' && reply.data.request_id === id)
    throw new ApiError('job_failed', 'Private task failed', reply.data.error);
  return reply.data;
}
