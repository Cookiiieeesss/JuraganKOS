import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAME_BANK_REFERENCE_RATE,
  getBankLoanUnlockStatus,
  calculateMonthlyInstallment,
  createPinjolTerms,
  expireUrgentSale,
  getBankAnnualRate,
  getLoanScheduleSummary,
  getNextLandRentalOfferDay,
  planLoanForeclosure,
  isUrgentSaleExpired
} from '../src/features/finance/loan-system.mjs';

test('bank loans unlock only after two active blocks and eight active rooms', () => {
  assert.equal(getBankLoanUnlockStatus({ activeBlockCount: 1, activeRoomCount: 4 }).unlocked, false);
  assert.equal(getBankLoanUnlockStatus({ activeBlockCount: 2, activeRoomCount: 7 }).unlocked, false);
  assert.equal(getBankLoanUnlockStatus({ activeBlockCount: 1, activeRoomCount: 8 }).unlocked, false);
  assert.deepEqual(getBankLoanUnlockStatus({ activeBlockCount: 2, activeRoomCount: 8 }), {
    unlocked: true, activeBlockCount: 2, activeRoomCount: 8, blocksRemaining: 0, roomsRemaining: 0
  });
});

test('land rental offers recur on a randomized day after a 14-day cooldown', () => {
  assert.equal(getNextLandRentalOfferDay(1, () => 0), 15);
  assert.equal(getNextLandRentalOfferDay(21, () => 0.999999), 41);
  assert.equal(getNextLandRentalOfferDay(21, () => 0.5), 38);
});

test('bank loan schedule starts 30 days after receipt and reports remaining payments and maturity date', () => {
  const firstPayment = getLoanScheduleSummary({
    provider: 'bank', createdDay: 17, nextDueDay: 47, intervalDays: 30,
    installmentsRemaining: 12, originalInstallmentCount: 12
  }, 17);
  assert.deepEqual(firstPayment, {
    remainingPayments: 12, remainingMonths: 12,
    maturityDay: 377, maturityMonth: 13, maturityDayOfMonth: 17
  });

  const afterFivePayments = getLoanScheduleSummary({
    provider: 'bank', createdDay: 17, nextDueDay: 197, intervalDays: 30,
    installmentsRemaining: 7, originalInstallmentCount: 12
  }, 197);
  assert.equal(afterFivePayments.remainingMonths, 7);
  assert.equal(afterFivePayments.remainingPayments, 7);
  assert.equal(afterFivePayments.maturityDay, 377);
});

test('pinjol maturity follows its selected short or monthly game tenor schedule', () => {
  const short = getLoanScheduleSummary({
    provider: 'pinjol', createdDay: 4, nextDueDay: 18, intervalDays: 14,
    installmentsRemaining: 1
  }, 4);
  assert.equal(short.maturityDay, 18);
  assert.equal(short.remainingPayments, 1);
  assert.equal(short.maturityMonth, 1);
  assert.equal(short.maturityDayOfMonth, 18);
});

test('secured and unsecured bank rates include the current BI benchmark plus a game spread', () => {
  assert.equal(GAME_BANK_REFERENCE_RATE, 0.0625);
  assert.equal(getBankAnnualRate(true), 0.0925);
  assert.equal(getBankAnnualRate(false), 0.1425);
  assert.ok(calculateMonthlyInstallment(10_000_000, getBankAnnualRate(false), 12) > 0);
});

test('pinjol terms stay in the OJK published tenor buckets and expose the total cost', () => {
  const short = createPinjolTerms(10_000_000, 14);
  const long = createPinjolTerms(50_000_000, 365);
  assert.equal(short.dailyRate, 0.003);
  assert.equal(short.installmentCount, 1);
  assert.equal(short.totalInterest, 420_000);
  assert.equal(createPinjolTerms(10_000_000, 180).dailyRate, 0.003);
  assert.equal(long.dailyRate, 0.002);
  assert.equal(long.installmentCount, 13);
  assert.equal(createPinjolTerms(10_000_000, 13), null);
});

test('urgent sale remains active for three days and expires on the fourth day', () => {
  assert.equal(isUrgentSaleExpired(true, 4, 3), false);
  assert.equal(isUrgentSaleExpired(true, 4, 4), true);
  assert.equal(isUrgentSaleExpired(false, 4, 10), false);
});

test('expired urgent sale transfers ownership once and clears its offer', () => {
  const plot = { urgentSale: true, urgentExpiresDay: 4, ownerChanged: false, ownerName: 'Owner Lama' };
  assert.equal(expireUrgentSale(plot, 3, 'Owner Baru'), false);
  assert.equal(plot.ownerName, 'Owner Lama');
  assert.equal(expireUrgentSale(plot, 4, 'Owner Baru'), true);
  assert.deepEqual(plot, { urgentSale: false, urgentExpiresDay: 0, ownerChanged: true, ownerName: 'Owner Baru' });
  assert.equal(expireUrgentSale(plot, 5, 'Owner Ketiga'), false);
  assert.equal(plot.ownerName, 'Owner Baru');
});

test('only bank default can foreclose Kos rooms; pinjol default leaves assets alone', () => {
  assert.deepEqual(planLoanForeclosure('pinjol', 12_000_000, 4, 8_000_000), {
    roomsToSeize: 0, foreclosedValue: 0, remainingDebt: 12_000_000
  });
  assert.deepEqual(planLoanForeclosure('bank', 12_000_000, 4, 8_000_000), {
    roomsToSeize: 2, foreclosedValue: 12_000_000, remainingDebt: 0
  });
});
