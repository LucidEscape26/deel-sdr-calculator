// Period calculations — 26 biweekly periods, proration, pay date logic

/**
 * Generate all 26 biweekly pay periods for 2026.
 * Biweekly schedule starting Jan 2, 2026 (first period: Jan 2 – Jan 15).
 * Pay date = period end + 2 business days (simplified: pay date = end date + 2 days, not crossing weekends).
 *
 * Standard 2026 biweekly schedule (period start, period end, pay date):
 * Period 1: Jan 2 – Jan 15, Pay Jan 16
 * Period 2: Jan 16 – Jan 29, Pay Jan 30
 * etc.
 */
export function generatePayPeriods() {
  const periods = [];

  // 2026 biweekly pay schedule — 26 periods
  // Start: Jan 2 2026, biweekly thereafter
  const scheduleStart = new Date(2026, 0, 2); // Jan 2, 2026

  for (let i = 0; i < 26; i++) {
    const periodStart = new Date(scheduleStart);
    periodStart.setDate(scheduleStart.getDate() + i * 14);

    const periodEnd = new Date(periodStart);
    periodEnd.setDate(periodStart.getDate() + 13);

    // Pay date: period end + 1 business day (next Friday or Monday)
    const payDate = getNextBusinessDay(periodEnd, 1);

    periods.push({
      periodNum: i + 1,
      periodStart,
      periodEnd,
      payDate,
    });
  }

  return periods;
}

/**
 * Get the next business day N days after a given date.
 * Skips weekends.
 */
function getNextBusinessDay(date, n = 1) {
  const result = new Date(date);
  let added = 0;
  while (added < n) {
    result.setDate(result.getDate() + 1);
    const dow = result.getDay();
    if (dow !== 0 && dow !== 6) added++;
  }
  return result;
}

/**
 * Count working days (Mon–Fri) between two dates, inclusive.
 * Equivalent to Excel NETWORKDAYS(start, end).
 */
export function networkDays(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (start > end) return 0;

  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const dow = cur.getDay();
    if (dow !== 0 && dow !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

/**
 * Calculate prorated hours and gross pay for a given period, based on employee start date.
 *
 * Standard period = 80 hours (2 weeks × 5 days × 8 hours).
 *
 * Rules:
 * - If pay date < start date → 0 hours, 0 pay
 * - If start date falls within period → prorate by NETWORKDAYS(start_date, period_end) × 8
 * - Otherwise → 80 hours
 *
 * @param {Date} periodStart
 * @param {Date} periodEnd
 * @param {Date|null} payDate
 * @param {Date|null} startDate
 * @param {number} biweeklyGross
 * @returns {{ hours: number, grossPay: number }}
 */
export function calcPeriodGross({ periodStart, periodEnd, payDate, startDate, biweeklyGross }) {
  if (!startDate) {
    return { hours: 80, grossPay: biweeklyGross };
  }

  const sd = new Date(startDate);
  const pe = new Date(periodEnd);

  // Period entirely before employee start — compare periodEnd (not payDate)
  // so a period ending before startDate always yields 0 pay even if payDate is after
  if (pe < sd) {
    return { hours: 0, grossPay: 0 };
  }

  // Employee started during this period
  if (sd >= new Date(periodStart) && sd <= new Date(periodEnd)) {
    const workDays = networkDays(sd, periodEnd);
    const hours = workDays * 8;
    const grossPay = (hours / 80) * biweeklyGross;
    return { hours, grossPay };
  }

  // Full period
  return { hours: 80, grossPay: biweeklyGross };
}

/**
 * Given a calendar month number (1–12), return a Date for the last day of that month in 2026.
 */
export function endOfMonth2026(monthNum) {
  // Month is 1-indexed; Date(year, month, 0) gives last day of month-1
  return new Date(2026, monthNum, 0);
}

/**
 * Given a quarter number (1–4), return the last day of that quarter in 2026.
 */
export function endOfQuarter2026(quarterNum) {
  const lastMonths = { 1: 3, 2: 6, 3: 9, 4: 12 };
  return endOfMonth2026(lastMonths[quarterNum]);
}

/**
 * Format a date as MM/DD/YYYY.
 */
export function fmtDate(date) {
  if (!date) return '—';
  const d = new Date(date);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

/**
 * Format currency: $1,234.56
 */
export function fmtCurrency(val, decimals = 2) {
  if (val === null || val === undefined || isNaN(val)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

/**
 * Format as percentage: 125.00%
 */
export function fmtPct(val, decimals = 1) {
  if (val === null || val === undefined || isNaN(val)) return '—';
  return `${(val * 100).toFixed(decimals)}%`;
}
