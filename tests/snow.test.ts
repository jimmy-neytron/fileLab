import test from 'node:test';
import assert from 'node:assert/strict';
import { SnowField } from '../src/core/snow-field.ts';
function seeded() { let seed = 12345; return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
const advance = (field: SnowField, seconds: number) => { for (let i = 0; i < seconds * 30; i++) field.step(1 / 30); };
const total = (field: SnowField) => field.depths.reduce((a, b) => a + b, 0) * 8 + field.flakes.filter(f => f.spray).reduce((a,b) => a + b.mass, 0);
test('falling snow accumulates and stays bounded over long sessions', () => {
  const field = new SnowField(1280, 800, seeded());
  assert.equal(total(field), 0);
  advance(field, 20);
  assert.ok(total(field) > 2000);
  advance(field, 600);
  assert.ok(field.depths.every(d => d >= 0 && d <= field.maxDepth));
  assert.ok(field.flakes.length <= 100);
});
test('sweeping redistributes snow and launches spray without losing mass below the cap', () => {
  const field = new SnowField(800, 600, seeded());
  field.depths.fill(10);
  const before = total(field);
  field.sweep(400, 592, 30, 0);
  assert.ok(field.depthAt(400) < 10);
  assert.ok(field.depthAt(448) > 10);
  assert.ok(field.flakes.some(f => f.spray && f.vy < 0));
  assert.ok(Math.abs(total(field) - before) < .01);
  advance(field, 2);
  assert.equal(field.flakes.filter(f => f.spray).length, 0);
});
test('pointer away from the snow does not move it; spray is bounded', () => {
  const field = new SnowField(390, 844, seeded());
  field.depths.fill(15);
  const previous = [...field.depths];
  field.sweep(200, 400, 40, 0);
  assert.deepEqual([...field.depths], previous);
  for (let i = 0; i < 400; i++) field.sweep(30 + (i * 13) % 320, 840, 40, 0);
  assert.ok(field.flakes.filter(f => f.spray).length <= 65);
  assert.ok(field.depths.every(d => d >= 0 && d <= field.maxDepth));
});
test('resize preserves accumulated snow and adapts particle and depth limits', () => {
  const field = new SnowField(1280, 800, seeded());
  field.depths.fill(20);
  field.resize(390, 844);
  assert.ok(field.depths.every(d => d === 20));
  assert.equal(field.maxDepth, 30);
  assert.ok(field.flakes.length < 40);
  advance(field, 5);
  assert.ok(field.depths.every(Number.isFinite));
});
