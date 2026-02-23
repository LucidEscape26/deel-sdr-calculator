// Commission calculations — authoritative math from SDR Outbound Calculator.xlsx

import { COMMISSION_CONFIG } from '../data/commissionConfig.js';

/**
 * Calculate SQO gross payout using progressive incremental tiers.
 * Each band applies its multiplier only to attainment within that band.
 *
 * @param {number} actuals      - Actual SQOs booked
 * @param {number} quota        - SQO quota for the period
 * @param {number} target       - Monthly SQO target payout ($)
 * @param {boolean} isRamp      - If true, suppress accelerators (bands 2–5)
 * @param {boolean} isMonthZero - If true, return guaranteed 100% of target
 * @returns {{ gross: number, attainment: number|null, multiplier: number|null, bandBreakdown: object[], isGuaranteed?: boolean }}
 */
export function calcSQOPayout({ actuals, quota, target, isRamp = false, isMonthZero = false }) {
  // Month 0: guaranteed 100% of monthly SQO target regardless of actuals
  if (isMonthZero) {
    return { gross: target, attainment: null, multiplier: null, bandBreakdown: [], isGuaranteed: true };
  }

  if (!quota || quota <= 0 || !target || target <= 0) {
    return { gross: 0, attainment: 0, multiplier: 1.0, bandBreakdown: [] };
  }

  const attainment = actuals / quota;
  const tiers = COMMISSION_CONFIG.sqoTiers;
  let totalGross = 0;
  const bandBreakdown = [];

  for (let i = 0; i < tiers.length; i++) {
    const tier = tiers[i];
    // Skip accelerator tiers during ramp
    if (isRamp && i > 0) {
      bandBreakdown.push({ band: i + 1, payout: 0, skipped: true });
      continue;
    }

    const bandMin = tier.min;
    const bandMax = tier.max === Infinity ? attainment : tier.max;

    // How much attainment falls within this band
    const bandAttainment = Math.max(0, Math.min(bandMax, attainment) - bandMin);
    const bandPayout = bandAttainment * target * tier.multiplier;
    totalGross += bandPayout;
    bandBreakdown.push({ band: i + 1, attainment: bandAttainment, payout: bandPayout, multiplier: tier.multiplier });
  }

  // Effective multiplier = gross / (attainment * target), avoid /0
  const effectiveMultiplier = attainment > 0 ? totalGross / (attainment * target) : 1.0;

  return { gross: totalGross, attainment, multiplier: effectiveMultiplier, bandBreakdown };
}

/**
 * Calculate ARR quarterly payout.
 * Below 100%: linear (attainment × quarterly_target)
 * Above 100%: base + 2× accelerator on over-attainment amount
 * Capped at 3× quarterly target.
 *
 * @param {number} qTDPipeline   - Quarter-to-date pipeline added ($)
 * @param {number} quarterlyQuota - Quarterly ARR quota ($)
 * @param {number} quarterlyTarget - Quarterly ARR target payout ($)
 * @param {boolean} isRamp        - If true, suppress 2× accelerator
 * @returns {{ gross: number, attainment: number }}
 */
export function calcARRPayout({ qtdPipeline, quarterlyQuota, quarterlyTarget, isRamp = false }) {
  if (!quarterlyQuota || quarterlyQuota <= 0 || !quarterlyTarget || quarterlyTarget <= 0) {
    return { gross: 0, attainment: 0 };
  }

  const attainment = qtdPipeline / quarterlyQuota;

  let gross;
  if (isRamp || attainment <= 1) {
    gross = attainment * quarterlyTarget;
  } else {
    const overAttainment = attainment - 1;
    gross = quarterlyTarget + overAttainment * quarterlyTarget * COMMISSION_CONFIG.arr.acceleratorMultiplier;
  }

  // No cap — 2× accelerator runs without ceiling

  return { gross, attainment };
}

/**
 * Calculate monthly incremental ARR payouts for a quarter.
 * Uses QTD formula and subtracts previously paid amounts.
 *
 * @param {number[]} monthlyPipeline  - [m1, m2, m3] pipeline added each month
 * @param {number} quarterlyQuota
 * @param {number} quarterlyTarget
 * @param {boolean} isRamp
 * @returns {{ m1: number, m2: number, m3: number, total: number, attainment: number }}
 */
export function calcARRQuarterlyPayouts({ monthlyPipeline, quarterlyQuota, quarterlyTarget, isRamp = false }) {
  const [m1Pipeline = 0, m2Pipeline = 0, m3Pipeline = 0] = monthlyPipeline;

  const qtd1 = m1Pipeline;
  const qtd2 = m1Pipeline + m2Pipeline;
  const qtd3 = m1Pipeline + m2Pipeline + m3Pipeline;

  const { gross: cum1 } = calcARRPayout({ qtdPipeline: qtd1, quarterlyQuota, quarterlyTarget, isRamp });
  const { gross: cum2 } = calcARRPayout({ qtdPipeline: qtd2, quarterlyQuota, quarterlyTarget, isRamp });
  const { gross: cum3, attainment } = calcARRPayout({ qtdPipeline: qtd3, quarterlyQuota, quarterlyTarget, isRamp });

  const m1 = cum1;
  const m2 = cum2 - cum1;
  const m3 = cum3 - cum2;
  const total = cum3;

  return { m1, m2, m3, total, attainment, cum1, cum2, cum3, qtd1, qtd2, qtd3 };
}

/**
 * Calculate net payout after supplemental withholding.
 *
 * @param {number} gross
 * @param {number} stateSupplementalRate
 * @returns {number}
 */
export function calcNetCommissionPayout(gross, stateSupplementalRate = 0) {
  const withholding = 0.22 + 0.062 + 0.0145 + stateSupplementalRate;
  return gross * (1 - withholding);
}

/**
 * Add calendar days to a date.
 */
export function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Compute the pay date for commission earned through a given period end date.
 * Pay date = EOM + 60 calendar days.
 */
export function calcCommissionPayDate(periodEndDate) {
  return addDays(periodEndDate, COMMISSION_CONFIG.arrearsDelayDays);
}
