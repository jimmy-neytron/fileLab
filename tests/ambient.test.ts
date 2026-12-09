import test from 'node:test';
import assert from 'node:assert/strict';
import {completionEffect,winterEnabled} from '../src/core/ambient-effects.ts';
test('winter season respects local calendar and explicit overrides', () => {
  for (const date of [new Date(2026,11,1),new Date(2027,0,7)]) assert.equal(winterEnabled('auto',date),true);
  for (const date of [new Date(2026,10,30),new Date(2027,0,8)]) assert.equal(winterEnabled('auto',date),false);
  assert.equal(winterEnabled('on',new Date(2026,6,1)),true);
  assert.equal(winterEnabled('off',new Date(2026,11,20)),false);
});
test('processing confirmation reflects real queue outcome', () => {
  assert.equal(completionEffect(2,0),'success');
  assert.equal(completionEffect(2,1),'partial');
  assert.equal(completionEffect(0,3),'idle');
  assert.equal(completionEffect(0,0),'idle');
});
