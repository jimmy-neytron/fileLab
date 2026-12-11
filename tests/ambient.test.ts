import test from 'node:test';
import assert from 'node:assert/strict';
import {winterEnabled} from '../src/core/ambient-effects.ts';
test('winter season respects local calendar and explicit overrides', () => {
  for (const date of [new Date(2026,11,1),new Date(2027,0,7)]) assert.equal(winterEnabled('auto',date),true);
  for (const date of [new Date(2026,10,30),new Date(2027,0,8)]) assert.equal(winterEnabled('auto',date),false);
  assert.equal(winterEnabled('on',new Date(2026,6,1)),true);
  assert.equal(winterEnabled('off',new Date(2026,11,20)),false);
});
