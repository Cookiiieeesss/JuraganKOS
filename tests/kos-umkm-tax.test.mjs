import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateKosMonthlyTax } from '../src/features/tax/kos-umkm-tax.mjs';

test('monthly business turnover below the threshold is not taxed', () => {
  assert.equal(calculateKosMonthlyTax(999_999_999), 0);
});

test('turnover at and above the threshold is taxed at 0.5 percent', () => {
  assert.equal(calculateKosMonthlyTax(1_000_000_000), 5_000_000);
  assert.equal(calculateKosMonthlyTax(1_500_000_000), 7_500_000);
  assert.equal(calculateKosMonthlyTax(2_000_000_000), 10_000_000);
});

test('invalid and negative turnover do not create a tax charge', () => {
  assert.equal(calculateKosMonthlyTax(-1), 0);
  assert.equal(calculateKosMonthlyTax(Number.NaN), 0);
  assert.equal(calculateKosMonthlyTax(Number.POSITIVE_INFINITY), 0);
});
