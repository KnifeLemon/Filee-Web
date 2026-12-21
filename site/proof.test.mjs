import assert from 'node:assert/strict';
import test from 'node:test';
import { atLeast, isPackage } from './src/proof.mjs';

test('atLeast rounds down, so the "+" stays true', () => {
  assert.equal(atLeast(37999, 'en'), '37.9K+');
  assert.equal(atLeast(1_049_000, 'en'), '1M+');
  assert.equal(atLeast(24, 'en'), '24+');
});

test('atLeast is short and in Latin digits in every language', () => {
  assert.equal(atLeast(38152, 'de'), '38.000+');
  assert.equal(atLeast(38152, 'ko'), '3.8만+');
  for (const lang of ['fa', 'ne', 'bn-BD', 'ar']) assert.match(atLeast(38152, lang), /^\D*38/);
});

test('downloads count Filee, not its checksums and signatures', () => {
  for (const name of ['Filee-Setup-2.7.0.exe', 'Filee-2.7.0-linux-x64.tar.gz', 'Filee-2.7.0-osx-arm64.dmg', 'Filee-2.7.0-portable.zip'])
    assert.ok(isPackage(name), name);
  for (const name of ['SHA256SUMS', 'SHA256SUMS.sig', 'SHA256SUMS.txt', 'Filee-Setup-2.7.0.exe.sig']) assert.ok(!isPackage(name), name);
});
