// BI-Rate reference verified 16 Dec 2026. The lender margins below are game rules.
export const GAME_BANK_REFERENCE_RATE = 0.0625;
export const BANK_LOAN_MIN_ACTIVE_BLOCKS = 2;
export const BANK_LOAN_MIN_ACTIVE_ROOMS = 8;

export function getBankLoanUnlockStatus({ activeBlockCount = 0, activeRoomCount = 0 } = {}) {
  const blocks = Math.max(0, Math.floor(Number(activeBlockCount) || 0));
  const rooms = Math.max(0, Math.floor(Number(activeRoomCount) || 0));
  return {
    unlocked: blocks >= BANK_LOAN_MIN_ACTIVE_BLOCKS && rooms >= BANK_LOAN_MIN_ACTIVE_ROOMS,
    activeBlockCount: blocks,
    activeRoomCount: rooms,
    blocksRemaining: Math.max(0, BANK_LOAN_MIN_ACTIVE_BLOCKS - blocks),
    roomsRemaining: Math.max(0, BANK_LOAN_MIN_ACTIVE_ROOMS - rooms)
  };
}

export function getBankAnnualRate(isSecured) {
  return Number((GAME_BANK_REFERENCE_RATE + (isSecured ? 0.03 : 0.08)).toFixed(4));
}

export function calculateMonthlyInstallment(principal, annualRate, months) {
  const amount = Number(principal);
  const rate = Number(annualRate) / 12;
  const count = Math.floor(Number(months));
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(rate) || rate < 0 || count < 1) return 0;
  if (rate === 0) return Math.ceil(amount / count);
  return Math.ceil(amount * rate / (1 - Math.pow(1 + rate, -count)));
}

export function getNextLandRentalOfferDay(day, random = Math.random) {
  const currentDay = Math.max(1, Math.floor(Number(day) || 1));
  const sample = Number(random());
  const normalizedSample = Number.isFinite(sample) ? Math.min(0.999999, Math.max(0, sample)) : 0;
  return currentDay + 14 + Math.floor(normalizedSample * 7);
}

export function getLoanScheduleSummary(loan, currentDay) {
  const startDay = Math.max(1, Math.floor(Number(loan?.createdDay) || 1));
  const hasRemainingCount = Object.prototype.hasOwnProperty.call(loan || {}, 'installmentsRemaining');
  const originalCount = Math.max(1, Math.floor(Number(loan?.originalInstallmentCount || loan?.termCount) || 1));
  const remainingPayments = loan?.closed
    ? 0
    : Math.max(0, Math.floor(hasRemainingCount ? Number(loan.installmentsRemaining) || 0 : originalCount));
  const intervalDays = Math.max(1, Math.floor(Number(loan?.intervalDays) || 30));
  const nextDueDay = Math.max(startDay + intervalDays, Math.floor(Number(loan?.nextDueDay) || 0));
  const maturityDay = remainingPayments > 0
    ? nextDueDay + ((remainingPayments - 1) * intervalDays)
    : startDay;
  const safeCurrentDay = Math.max(1, Math.floor(Number(currentDay) || 1));
  const daysUntilMaturity = Math.max(0, maturityDay - safeCurrentDay);
  return {
    remainingPayments,
    remainingMonths: remainingPayments === 0
      ? 0
      : loan?.provider === 'bank' ? remainingPayments : Math.ceil(daysUntilMaturity / 30),
    maturityDay,
    maturityMonth: Math.floor((maturityDay - 1) / 30) + 1,
    maturityDayOfMonth: ((maturityDay - 1) % 30) + 1
  };
}

export function createPinjolTerms(principal, tenorDays) {
  const amount = Number(principal);
  const days = Math.floor(Number(tenorDays));
  if (!Number.isFinite(amount) || amount <= 0 || days < 14 || days > 365) return null;
  // Game values follow OJK's published maximum economic benefit by tenor bucket.
  const dailyRate = days <= 180 ? 0.003 : 0.002;
  const installmentCount = Math.max(1, Math.ceil(days / 30));
  const totalInterest = Math.ceil(amount * dailyRate * days);
  return {
    dailyRate,
    totalInterest,
    totalPayment: amount + totalInterest,
    installmentCount,
    installmentAmount: Math.ceil((amount + totalInterest) / installmentCount),
    intervalDays: Math.max(14, Math.floor(days / installmentCount))
  };
}

export function isUrgentSaleExpired(urgentSale, expiresDay, currentDay) {
  return Boolean(urgentSale) && Number.isFinite(Number(expiresDay)) && Number(currentDay) >= Number(expiresDay);
}

export function expireUrgentSale(plot, currentDay, nextOwnerName) {
  if (!plot || !isUrgentSaleExpired(plot.urgentSale, plot.urgentExpiresDay, currentDay)) return false;
  plot.urgentSale = false;
  plot.urgentExpiresDay = 0;
  plot.ownerChanged = true;
  plot.ownerName = nextOwnerName;
  return true;
}

export function planLoanForeclosure(provider, amountOwed, availableRooms, valuePerRoom) {
  const owed = Math.max(0, Number(amountOwed) || 0);
  const roomValue = Math.max(0, Number(valuePerRoom) || 0);
  if (provider !== 'bank' || owed === 0 || roomValue === 0) {
    return { roomsToSeize: 0, foreclosedValue: 0, remainingDebt: owed };
  }
  const roomCount = Math.max(0, Math.floor(Number(availableRooms) || 0));
  const roomsToSeize = Math.min(roomCount, Math.ceil(owed / roomValue));
  const foreclosedValue = Math.min(owed, roomsToSeize * roomValue);
  return { roomsToSeize, foreclosedValue, remainingDebt: owed - foreclosedValue };
}
