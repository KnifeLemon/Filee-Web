import assert from 'node:assert/strict';
import test from 'node:test';
import { atLeast } from './src/proof.mjs';

test('atLeast rounds down, so the "+" stays true', () => {
  assert.equal(atLeast(37999, 'en'), '37.9K+');
  assert.equal(atLeast(1_049_000, 'en'), '1M+');
  assert.equal(atLeast(24, 'en'), '24+');
});
