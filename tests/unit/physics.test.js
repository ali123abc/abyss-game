import test from 'node:test';
import assert from 'node:assert/strict';
import { knock, mass, outline, BOUNCE } from '../../js/physics.js';

const cell = (r, vx, extra = {}) => ({ r, vx, vy: 0, spin: 0, ...extra });
const push = c => mass(c) * c.vx;

test('two equal cells that clash head on are thrown back at about the speed they came', () => {
  const a = cell(1, 4), b = cell(1, -4); knock(a, b, 1, 0, 1, 0, 1, 1, BOUNCE.clash, 0);
  assert.ok(a.vx < -3 && b.vx > 3); assert.ok(Math.abs(a.vx + b.vx) < 1e-9);
});
test('a knock never creates or loses push, whatever the sizes', () => {
  for (const [r, q] of [[1, 1], [.5, 3], [6, 1]]) { const a = cell(r, 5), b = cell(q, -2), was = push(a) + push(b); knock(a, b, .8, .6, 1, 0, r, q, .5, .3, 4); assert.ok(Math.abs(push(a) + push(b) - was) < 1e-6); }
});
test('a giant hardly notices a small cell, which is thrown back', () => {
  const small = cell(1, 5), giant = cell(4, 0); knock(small, giant, 1, 0, 1, 0, 1, 4, BOUNCE.shell, 0); assert.ok(small.vx < -2); assert.ok(giant.vx < .8);
});
test('shell makes a cell heavier until it breaks', () => {
  const plate = t => ({ k: 'plate', t }); assert.ok(mass(cell(1, 0, { armour: [plate(0), plate(0)] })) > mass(cell(1, 0))); assert.equal(mass(cell(1, 0, { armour: [plate(5)] })), mass(cell(1, 0)));
});
test('a glancing knock turns both cells, and a dead straight one does not', () => {
  const a = cell(1, 3, { vy: 3 }), b = cell(1, 0); knock(a, b, 1, 0, 1, 0, 1, 1, .3, .35); assert.ok(Math.abs(a.spin) > .1 && Math.abs(b.spin) > .1);
  const c = cell(1, 3), d = cell(1, 0); knock(c, d, 1, 0, 1, 0, 1, 1, .3, .35); assert.equal(Math.abs(c.spin) + Math.abs(d.spin), 0);
});
test('a slow touch settles instead of bouncing', () => { const a = cell(1, .5), b = cell(1, 0); knock(a, b, 1, 0, 1, 0, 1, 1, .9, 0); assert.ok(Math.abs(a.vx - b.vx) < 1e-9); });
test('a long body reaches further in front than at its sides', () => { const s = outline({ len: 1.6, taper: 0 }); assert.ok(s[24].d > 1.2); assert.ok(s[36].d < .85); });
