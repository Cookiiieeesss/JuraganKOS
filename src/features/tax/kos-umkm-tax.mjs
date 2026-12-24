export const KOS_TAX_TURNOVER_THRESHOLD = 1_000_000_000;
export const KOS_TAX_RATE = 0.005;

export function calculateKosMonthlyTax(monthlyTurnover) {
  const turnover = Number(monthlyTurnover);
  if (!Number.isFinite(turnover) || turnover < KOS_TAX_TURNOVER_THRESHOLD) return 0;
  return Math.round(turnover * KOS_TAX_RATE);
}
