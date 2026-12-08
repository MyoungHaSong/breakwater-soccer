import { FIELD } from '../sim/field.js';

export function project(x, y, z = 0) {
  const depth = (y - FIELD.top) / (FIELD.bottom - FIELD.top);
  const scale = .92 + .18 * depth;
  return { x: 480 + (x - 480) * scale, y: 168 + depth * 322 - z * scale, scale };
}

export function unproject(x, y) {
  const depth = (y - 168) / 322;
  return { x: 480 + (x - 480) / (.92 + .18 * depth), y: FIELD.top + depth * (FIELD.bottom - FIELD.top) };
}
