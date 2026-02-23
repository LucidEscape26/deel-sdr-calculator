// Central state hook — all inputs + derived calculations flow through here

import { useState, useMemo } from 'react';
import { calcPaycheck, calcStateTax } from '../utils/taxCalc.js';
import { calcSQOPayout, calcARRQuarterlyPayouts, calcNetCommissionPayout, calcCommissionPayDate } from '../utils/commissionCalc.js';
import { generatePayPeriods, calcPeriodGross, endOfMonth2026, endOfQuarter2026, fmtDate } from '../utils/periodCalc.js';
import { COMMISSION_CONFIG, getRampFraction } from '../data/commissionConfig.js';
import { STATE_MAP } from '../data/stateTaxRates.js';

// ─── Default Inputs ───────────────────────────────────────────────────────────
const DEFAULT_INPUTS = {
  annualBaseSalary: 48000,
  annualOTE: 80000,
  stateCode: 'TX',
  startDate: '',           // ISO date string e.g. '2026-01-05'
  filingStatus: 'single',  // 'single'|'mfj'|'mfs'|'hoh'
  contribution401kPct: 5,  // stored as whole number (5 = 5%)
  benefitsPerPaycheck: 95,
  exemptionStatus: 'none',    // 'none'|'federal_exempt'|'extra_allowance'
  exemptionAllowance: 0,      // dollar amount per paycheck for extra_allowance
};

// ─── Default Commission Inputs ─────────────────────────────────────────────────
function defaultSQOInputs() {
  return COMMISSION_CONFIG.months.map((month, idx) => ({
    month,
    monthNum: idx + 1,
    actuals: '',
    quota: '',
  }));
}

function defaultARRInputs() {
  return COMMISSION_CONFIG.quarters.map(q => ({
    ...q,
    m1: '',
    m2: '',
    m3: '',
    quarterlyQuota: '',  // user-editable quarterly pipeline quota
  }));
}

// ─── Dynamic ramp helper ──────────────────────────────────────────────────────
/**
 * Calculate ramp fraction and month-zero status for a given calendar month,
 * based on the employee's start date.
 *
 * Rules when startDate is provided:
 *   - If startDay === 1: that month is "Month 0" (guaranteed)
 *   - If startDay > 1:  that month AND the next are both "Month 0"
 *   - After Month 0(s): +1=33%, +2=66%, +3+=100%
 *   - Months before startDate: rampFraction=0, isMonthZero=false (pre-hire)
 *
 * Fallback (no startDate): uses hardcoded Jan=0%, Feb=33%, Mar=67%, Apr+=100%
 */
function calcDynamicRamp(monthNum, startDate) {
  if (!startDate) {
    const rampFraction = getRampFraction(monthNum);
    return { rampFraction, isMonthZero: rampFraction === 0 };
  }

  // Parse without timezone drift
  const parts = startDate.split('-');
  const sd = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const startDay = sd.getDate();
  const startMonthNum = sd.getMonth() + 1; // 1-based

  // Months before the hire month: pre-hire, no pay
  if (monthNum < startMonthNum) {
    return { rampFraction: 0, isMonthZero: false };
  }

  // Determine which months are "Month 0" (guaranteed)
  let monthZeroMonths;
  if (startDay === 1) {
    monthZeroMonths = [startMonthNum];
  } else {
    const nextMonth = startMonthNum === 12 ? 1 : startMonthNum + 1;
    monthZeroMonths = [startMonthNum, nextMonth];
  }

  if (monthZeroMonths.includes(monthNum)) {
    return { rampFraction: 0, isMonthZero: true };
  }

  // Ramp months after Month 0
  const lastMonthZero = monthZeroMonths[monthZeroMonths.length - 1];
  const monthsAfter = monthNum - lastMonthZero;

  if (monthsAfter === 1) return { rampFraction: 0.33, isMonthZero: false };
  if (monthsAfter === 2) return { rampFraction: 0.66, isMonthZero: false };
  return { rampFraction: 1.0, isMonthZero: false };
}

export function usePayrollState() {
  // ─── User-editable inputs ───────────────────────────────────────────────────
  const [inputs, setInputs] = useState(DEFAULT_INPUTS);
  const [sqoInputs, setSqoInputs] = useState(defaultSQOInputs);
  const [arrInputs, setArrInputs] = useState(defaultARRInputs);

  // ─── Input setters ──────────────────────────────────────────────────────────
  function updateInput(field, value) {
    setInputs(prev => ({ ...prev, [field]: value }));
  }

  function updateSQO(monthNum, field, value) {
    setSqoInputs(prev =>
      prev.map(row => row.monthNum === monthNum ? { ...row, [field]: value } : row)
    );
  }

  function updateARR(qIdx, field, value) {
    setArrInputs(prev =>
      prev.map((row, i) => i === qIdx ? { ...row, [field]: value } : row)
    );
  }

  // ─── Derived calculations ────────────────────────────────────────────────────
  const derived = useMemo(() => {
    const {
      annualBaseSalary,
      annualOTE,
      stateCode,
      startDate,
      filingStatus,
      contribution401kPct,
      benefitsPerPaycheck,
      exemptionStatus,
      exemptionAllowance,
    } = inputs;

    const contribution401kFrac = (contribution401kPct || 0) / 100;

    // ── Compensation targets ──
    const variableTarget = annualOTE - annualBaseSalary;
    const sqoAnnualTarget = variableTarget * COMMISSION_CONFIG.sqoShare;
    const arrAnnualTarget = variableTarget * COMMISSION_CONFIG.arrShare;
    const monthlySQOTarget = sqoAnnualTarget / 12;
    const quarterlyARRTarget = arrAnnualTarget / 4;
    const biweeklyGross = annualBaseSalary / 26;

    // ── Pre-tax deductions ──
    const annual401k = annualBaseSalary * contribution401kFrac;
    const annualBenefits = benefitsPerPaycheck * 26;
    const contribution401kPerPaycheck = annual401k / 26;
    const totalPreTaxDeductions = contribution401kPerPaycheck + benefitsPerPaycheck;

    // ── Federal/state tax ──
    const federal = calcPaycheck({
      annualBaseSalary,
      filingStatus,
      stateCode,
      contribution401kPct: contribution401kFrac,
      benefitsPerPaycheck,
      exemptionStatus,
      exemptionAllowance: Number(exemptionAllowance) || 0,
    });

    // ── State info ──
    const stateInfo = STATE_MAP[stateCode] || {};

    // ── SQO calculations ──
    const sqoRows = sqoInputs.map(row => {
      const { rampFraction, isMonthZero } = calcDynamicRamp(row.monthNum, startDate);
      const isRamp = rampFraction < 1.0 && !isMonthZero;
      // For Month 0, use full monthlySQOTarget (guaranteed); otherwise scale by ramp
      const effectiveTarget = isMonthZero ? monthlySQOTarget : monthlySQOTarget * rampFraction;

      const quota = row.quota !== '' ? Number(row.quota) : null;
      const actuals = row.actuals !== '' ? Number(row.actuals) : 0;

      let result = { gross: 0, attainment: 0, multiplier: 1.0, bandBreakdown: [] };
      if (isMonthZero) {
        // Guaranteed payout regardless of quota/actuals
        result = calcSQOPayout({
          actuals,
          quota: quota || 1,
          target: effectiveTarget,
          isRamp: false,
          isMonthZero: true,
        });
      } else if (quota !== null && quota > 0) {
        result = calcSQOPayout({
          actuals,
          quota,
          target: effectiveTarget,
          isRamp,
          isMonthZero: false,
        });
      }

      const periodEnd = endOfMonth2026(row.monthNum);
      const payDate = calcCommissionPayDate(periodEnd);

      const net = calcNetCommissionPayout(result.gross, stateInfo.topMarginalRate || 0);

      return {
        ...row,
        rampFraction,
        isMonthZero,
        isRamp,
        effectiveTarget,
        monthlySQOTarget,
        quota,
        actuals,
        ...result,
        net,
        periodEnd,
        payDate,
        payDateStr: fmtDate(payDate),
        is2027: payDate.getFullYear() === 2027,
      };
    });

    // ── ARR calculations ──
    const fullyRampedQuarterlyPipelineQuota = 700000;

    const arrRows = arrInputs.map((row, qIdx) => {
      const quarterNum = qIdx + 1;
      // Determine ramp for the quarter based on last month of quarter
      const lastMonthOfQ = row.monthNums[2];
      const { rampFraction, isMonthZero: qIsMonthZero } = calcDynamicRamp(lastMonthOfQ, startDate);
      const isRamp = rampFraction < 1.0 && !qIsMonthZero;

      // Use user-provided quota or fall back to default
      const effectivePipelineQuota = row.quarterlyQuota !== '' && Number(row.quarterlyQuota) > 0
        ? Number(row.quarterlyQuota)
        : fullyRampedQuarterlyPipelineQuota;

      const m1Pipeline = row.m1 !== '' ? Number(row.m1) : 0;
      const m2Pipeline = row.m2 !== '' ? Number(row.m2) : 0;
      const m3Pipeline = row.m3 !== '' ? Number(row.m3) : 0;

      const payouts = calcARRQuarterlyPayouts({
        monthlyPipeline: [m1Pipeline, m2Pipeline, m3Pipeline],
        quarterlyQuota: effectivePipelineQuota,
        quarterlyTarget: quarterlyARRTarget,
        isRamp,
      });

      const periodEnd = endOfQuarter2026(quarterNum);
      const payDate = calcCommissionPayDate(periodEnd);

      const netM1 = calcNetCommissionPayout(payouts.m1, stateInfo.topMarginalRate || 0);
      const netM2 = calcNetCommissionPayout(payouts.m2, stateInfo.topMarginalRate || 0);
      const netM3 = calcNetCommissionPayout(payouts.m3, stateInfo.topMarginalRate || 0);

      return {
        ...row,
        quarterNum,
        rampFraction,
        isRamp,
        effectivePipelineQuota,
        m1Pipeline, m2Pipeline, m3Pipeline,
        ...payouts,
        netM1, netM2, netM3,
        netTotal: netM1 + netM2 + netM3,
        periodEnd,
        payDate,
        payDateStr: fmtDate(payDate),
        is2027: payDate.getFullYear() === 2027,
      };
    });

    // ── Payroll schedule ──
    const payPeriods = generatePayPeriods();
    const startDateObj = startDate ? (() => {
      const parts = startDate.split('-');
      return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    })() : null;

    // Build commission lookups by pay date string (both net and gross)
    const sqoByPayDate = {};      // net
    const arrByPayDate = {};      // net
    const sqoGrossByPayDate = {}; // gross
    const arrGrossByPayDate = {}; // gross

    sqoRows.forEach(row => {
      const key = fmtDate(row.payDate);
      sqoByPayDate[key] = (sqoByPayDate[key] || 0) + row.net;
      sqoGrossByPayDate[key] = (sqoGrossByPayDate[key] || 0) + row.gross;
    });

    arrRows.forEach(row => {
      const key = fmtDate(row.payDate);
      arrByPayDate[key] = (arrByPayDate[key] || 0) + row.netTotal;
      arrGrossByPayDate[key] = (arrGrossByPayDate[key] || 0) + row.total;
    });

    const payrollRows = payPeriods.map(period => {
      const { hours, grossPay } = calcPeriodGross({
        periodStart: period.periodStart,
        periodEnd: period.periodEnd,
        payDate: period.payDate,
        startDate: startDateObj,
        biweeklyGross,
      });

      // Prorate deductions proportionally to hours
      const fraction = hours / 80;
      const deduct401k = federal.contribution401kPerPaycheck * fraction;
      const deductBenefits = federal.benefitsPerPaycheck * fraction;
      const deductFederal = federal.federal.perPaycheck * fraction;
      const deductSS = federal.fica.ssPerPaycheck * fraction;
      const deductMedicare = federal.fica.medicarePerPaycheck * fraction;
      const deductState = federal.state.perPaycheck * fraction;

      const payDateKey = fmtDate(period.payDate);
      const sqoNet = sqoByPayDate[payDateKey] || 0;
      const arrNet = arrByPayDate[payDateKey] || 0;
      const sqoGross = sqoGrossByPayDate[payDateKey] || 0;
      const arrGross = arrGrossByPayDate[payDateKey] || 0;
      const sqoTax = sqoGross - sqoNet;
      const arrTax = arrGross - arrNet;
      const commissionTax = sqoTax + arrTax;

      const netPaycheck = grossPay - deduct401k - deductBenefits - deductFederal - deductSS - deductMedicare - deductState + sqoNet + arrNet;

      return {
        ...period,
        hours,
        grossPay,
        deduct401k,
        deductBenefits,
        deductFederal,
        deductSS,
        deductMedicare,
        deductState,
        sqoNet,
        arrNet,
        sqoGross,
        arrGross,
        sqoTax,
        arrTax,
        commissionTax,
        netPaycheck,
        isBeforeStart: hours === 0 && startDateObj !== null && new Date(period.periodEnd) < startDateObj,
        hasCommission: sqoNet > 0 || arrNet > 0,
      };
    });

    // Monthly net totals (show on last period of each month)
    const monthlyTotals = {};
    payrollRows.forEach(row => {
      const monthKey = `${row.payDate.getFullYear()}-${row.payDate.getMonth()}`;
      if (!monthlyTotals[monthKey]) monthlyTotals[monthKey] = 0;
      monthlyTotals[monthKey] += row.netPaycheck;
    });

    // Year totals
    const yearTotals = payrollRows.reduce((acc, row) => ({
      grossPay: acc.grossPay + row.grossPay,
      deduct401k: acc.deduct401k + row.deduct401k,
      deductBenefits: acc.deductBenefits + row.deductBenefits,
      deductFederal: acc.deductFederal + row.deductFederal,
      deductSS: acc.deductSS + row.deductSS,
      deductMedicare: acc.deductMedicare + row.deductMedicare,
      deductState: acc.deductState + row.deductState,
      sqoNet: acc.sqoNet + row.sqoNet,
      arrNet: acc.arrNet + row.arrNet,
      sqoGross: acc.sqoGross + row.sqoGross,
      arrGross: acc.arrGross + row.arrGross,
      commissionTax: acc.commissionTax + row.commissionTax,
      netPaycheck: acc.netPaycheck + row.netPaycheck,
    }), {
      grossPay: 0, deduct401k: 0, deductBenefits: 0, deductFederal: 0,
      deductSS: 0, deductMedicare: 0, deductState: 0,
      sqoNet: 0, arrNet: 0, sqoGross: 0, arrGross: 0, commissionTax: 0, netPaycheck: 0,
    });

    // Commission summary stats
    const totalGrossSQO = sqoRows.reduce((s, r) => s + r.gross, 0);
    const totalNetSQO = sqoRows.reduce((s, r) => s + r.net, 0);
    const totalGrossARR = arrRows.reduce((s, r) => s + r.total, 0);
    const totalNetARR = arrRows.reduce((s, r) => s + r.netTotal, 0);

    const validSQORows = sqoRows.filter(r => r.quota !== null && r.quota > 0);
    const avgSQOAttainment = validSQORows.length > 0
      ? validSQORows.filter(r => r.attainment !== null).reduce((s, r) => s + r.attainment, 0) / validSQORows.filter(r => r.attainment !== null).length
      : 0;
    const avgSQOMultiplier = validSQORows.filter(r => r.multiplier !== null).length > 0
      ? validSQORows.filter(r => r.multiplier !== null).reduce((s, r) => s + r.multiplier, 0) / validSQORows.filter(r => r.multiplier !== null).length
      : 1.0;

    const validARRRows = arrRows.filter(r => r.m1Pipeline + r.m2Pipeline + r.m3Pipeline > 0);
    const avgARRAttainment = validARRRows.length > 0
      ? validARRRows.reduce((s, r) => s + r.attainment, 0) / validARRRows.length
      : 0;

    return {
      // Compensation
      variableTarget,
      sqoAnnualTarget,
      arrAnnualTarget,
      monthlySQOTarget,
      quarterlyARRTarget,
      biweeklyGross,

      // Deductions
      annual401k,
      annualBenefits,
      contribution401kPerPaycheck,
      totalPreTaxDeductions,

      // Tax results
      federal,
      stateInfo,

      // Commission
      sqoRows,
      arrRows,
      totalGrossSQO,
      totalNetSQO,
      totalGrossARR,
      totalNetARR,
      totalGrossCommission: totalGrossSQO + totalGrossARR,
      totalNetCommission: totalNetSQO + totalNetARR,
      avgSQOAttainment,
      avgSQOMultiplier,
      avgARRAttainment,

      // Payroll
      payrollRows,
      yearTotals,
      monthlyTotals,

      // Meta
      fullyRampedQuarterlyPipelineQuota,
    };
  }, [inputs, sqoInputs, arrInputs]);

  return {
    inputs,
    updateInput,
    sqoInputs,
    updateSQO,
    arrInputs,
    updateARR,
    derived,
  };
}
