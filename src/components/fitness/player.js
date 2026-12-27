import { clamp, rad } from './skeleton.js';

export const speedOptions = [0.5, 1, 1.5];
export const orbit = 2 * Math.PI;
export const wrap = (angle) => ((angle % orbit) + orbit) % orbit;
export function initialCamera(view = 0) {
  return { yaw: rad(view), zoom: 1, panX: 0, panY: 0 };
}
export function padZoom(camera, value) {
  const zoom = clamp(value, 1, 3);
  if (zoom === 1) return { ...camera, zoom, panX: 0, panY: 0 };
  const limit = (zoom - 1) * 110;
  return {
    ...camera,
    zoom,
    panX: clamp(camera.panX, -limit, limit),
    panY: clamp(camera.panY, -limit, limit),
  };
}
export function dragIntent(dx, dy, pan) {
  if (Math.hypot(dx, dy) < 5) return 'tap';
  if (pan) return 'pan';
  return Math.abs(dx) > Math.abs(dy) ? 'rotate' : 'scroll';
}
export function dragCamera(start, dx, dy, size, pan) {
  const k = 240 / Math.max(1, size);
  if (pan) return padZoom({ ...start, panX: start.panX + dx * k, panY: start.panY + dy * k }, start.zoom);
  return { ...start, yaw: wrap(start.yaw + (dx * orbit) / Math.max(1, size)) };
}
export function tick(phase, dt, ms, speed, loop) {
  const next = phase + (clamp(dt, 0, 100) * speed) / ms;
  return loop ? next % 1 : Math.min(1, next);
}
export function phaseIndex(phase, count) {
  return Math.min(count - 1, Math.floor(phase * count));
}
export function stepPhase(phase, count, delta) {
  return ((phaseIndex(phase, count) + delta + count) % count) / count;
}
