import test from 'node:test';
import assert from 'node:assert/strict';
import { followJob } from '../src/services/privateJob.js';

const id = '2bb85c6e-83ec-4351-8f0c-5658b83de8aa';
const queued = { status: 202, data: { request_id: id, state: 'queued' } };
const immediate = async () => {};

test('private inference follows only its own receipt until the API completes', async () => {
  const states = [];
  const controller = new AbortController();
  const track = { signal: controller.signal, update: (state) => states.push(state) };
  const replies = [
    { status: 202, data: { ...queued.data, state: 'running' } },
    { status: 200, data: { items: [] } },
  ];
  const result = await followJob(queued, id, track, async (path, options) => {
    assert.equal(path, 'ai/jobs/' + id + '/');
    assert.equal(options.signal, controller.signal);
    return replies.shift();
  }, immediate);
  assert.deepEqual(states, ['queued', 'running']);
  assert.deepEqual(result, { items: [] });
  await assert.rejects(followJob(queued, 'other', track, assert.fail, immediate), { code: 'invalid_response' });
});

test('lost focus cancels polling without issuing another request', async () => {
  const controller = new AbortController();
  const track = { signal: controller.signal, update: () => controller.abort() };
  await assert.rejects(followJob(queued, id, track, assert.fail), { code: 'cancelled' });
});

test('completed retries do not poll and terminal failures are distinct from a lost network', async () => {
  const track = { signal: new AbortController().signal, update: () => {} };
  const done = { status: 201, data: [{ id: 9 }] };
  assert.equal(await followJob(done, id, track, assert.fail), done.data);
  const fail = async () => ({ status: 200, data: { request_id: id, state: 'failed', error: 504 } });
  await assert.rejects(followJob(queued, id, track, fail, immediate), { code: 'job_failed', status: 504 });
  const lost = new Error('offline');
  await assert.rejects(followJob(queued, id, track, async () => { throw lost; }, immediate), lost);
});
