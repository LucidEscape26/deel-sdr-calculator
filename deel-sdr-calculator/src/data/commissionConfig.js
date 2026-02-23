// Commission configuration — matches SDR Outbound Calculator.xlsx

export const COMMISSION_CONFIG = {
  year: 2026,
  payPeriodsPerYear: 26,
  arrearsDelayDays: 60,

  // SQO commission tier structure (progressive incremental)
  sqoTiers: [
    { min: 0.00, max: 1.00, multiplier: 1.00 },
    { min: 1.00, max: 1.25, multiplier: 1.25 },
    { min: 1.25, max: 1.50, multiplier: 1.50 },
    { min: 1.50, max: 1.75, multiplier: 1.75 },
    { min: 1.75, max: Infinity, multiplier: 2.00 },
  ],

  // ARR quarterly payout config
  arr: {
    acceleratorMultiplier: 2.0,  // 2x on over-attainment
    maxPayoutMultiplier: 3.0,    // cap at 3x quarterly target
  },

  // Ramp schedule: month index (0 = Jan) → ramp fraction
  // Key = calendar month number (1–12)
  rampSchedule: {
    1: 0.00,   // January  — 0% (hire Jan 1 assumption; adjust per start date)
    2: 0.33,   // February — 33%
    3: 0.67,   // March    — 67%
    4: 1.00,   // April+   — 100%
  },

  // SQO split of variable pay
  sqoShare: 0.75,   // 75% of variable
  arrShare: 0.25,   // 25% of variable

  // Calendar months for SQO rows
  months: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ],

  // Quarters for ARR rows
  quarters: [
    { name: 'Q1 2026', months: ['January', 'February', 'March'], monthNums: [1, 2, 3] },
    { name: 'Q2 2026', months: ['April', 'May', 'June'], monthNums: [4, 5, 6] },
    { name: 'Q3 2026', months: ['July', 'August', 'September'], monthNums: [7, 8, 9] },
    { name: 'Q4 2026', months: ['October', 'November', 'December'], monthNums: [10, 11, 12] },
  ],
};

// Ramp helper: given a calendar month (1-12), return ramp fraction
export function getRampFraction(monthNum) {
  const schedule = COMMISSION_CONFIG.rampSchedule;
  if (monthNum <= 1) return schedule[1] ?? 0;
  if (monthNum === 2) return schedule[2];
  if (monthNum === 3) return schedule[3];
  return 1.0; // April and beyond: fully ramped
}
