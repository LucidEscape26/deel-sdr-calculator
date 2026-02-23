// Tax calculations — federal progressive, FICA, state bracket lookup

import { FEDERAL_BRACKETS, STANDARD_DEDUCTIONS, FICA } from '../data/federalTaxBrackets.js';
import { STATE_MAP } from '../data/stateTaxRates.js';

/**
 * Apply progressive tax brackets to a taxable income amount.
 * @param {number} taxableIncome
 * @param {object[]} brackets - [{min, max, rate}]
 * @returns {number} annual tax
 */
export function applyBrackets(taxableIncome, brackets) {
  if (!brackets || brackets.length === 0 || taxableIncome <= 0) return 0;
  let tax = 0;
  for (const bracket of brackets) {
    if (taxableIncome <= bracket.min) break;
    const taxable = Math.min(taxableIncome, bracket.max === Infinity ? taxableIncome : bracket.max) - bracket.min;
    tax += taxable * bracket.rate;
  }
  return tax;
}

/**
 * Calculate annual federal income tax using annualized percentage method.
 *
 * @param {number} annualGross        - Annual base salary
 * @param {string} filingStatus       - 'single'|'mfj'|'mfs'|'hoh'
 * @param {number} annual401k         - Annual 401(k) contribution (pre-tax)
 * @param {number} annualBenefits     - Annual benefits (pre-tax)
 * @returns {{ annualTax: number, annualTaxableIncome: number, perPaycheck: number }}
 */
export function calcFederalTax({ annualGross, filingStatus = 'single', annual401k = 0, annualBenefits = 0 }) {
  const stdDeduction = STANDARD_DEDUCTIONS[filingStatus] ?? STANDARD_DEDUCTIONS.single;
  const preTax = annual401k + annualBenefits;
  const annualTaxableIncome = Math.max(0, annualGross - preTax - stdDeduction);
  const brackets = FEDERAL_BRACKETS[filingStatus] ?? FEDERAL_BRACKETS.single;
  const annualTax = applyBrackets(annualTaxableIncome, brackets);
  const perPaycheck = annualTax / 26;
  return { annualTax, annualTaxableIncome, perPaycheck, preTax, stdDeduction };
}

/**
 * Calculate annual FICA taxes.
 *
 * @param {number} annualWages
 * @returns {{ ssAnnual, medicareAnnual, additionalMedicareAnnual, ssPerPaycheck, medicarePerPaycheck, totalPerPaycheck }}
 */
export function calcFICA({ annualWages }) {
  const ssWages = Math.min(annualWages, FICA.socialSecurityWageCap);
  const ssAnnual = ssWages * FICA.socialSecurityRate;

  const medicareAnnual = annualWages * FICA.medicareRate;

  const additionalMedicareWages = Math.max(0, annualWages - FICA.additionalMedicareThreshold);
  const additionalMedicareAnnual = additionalMedicareWages * FICA.additionalMedicareRate;

  const ssPerPaycheck = ssAnnual / 26;
  const medicarePerPaycheck = (medicareAnnual + additionalMedicareAnnual) / 26;

  return {
    ssAnnual,
    medicareAnnual,
    additionalMedicareAnnual,
    ssPerPaycheck,
    medicarePerPaycheck,
    totalPerPaycheck: ssPerPaycheck + medicarePerPaycheck,
  };
}

/**
 * Calculate annual state income tax.
 *
 * @param {string} stateCode
 * @param {number} annualGross
 * @param {number} preTaxDeductions - annual 401k + benefits (pre-tax)
 * @returns {{ annualTax, annualTaxableIncome, perPaycheck, topMarginalRate, standardDeduction, personalExemption }}
 */
export function calcStateTax({ stateCode, annualGross, preTaxDeductions = 0 }) {
  const state = STATE_MAP[stateCode];
  if (!state || state.noTax) {
    return {
      annualTax: 0, annualTaxableIncome: 0, perPaycheck: 0,
      topMarginalRate: 0, standardDeduction: 0, personalExemption: 0,
    };
  }

  const { standardDeduction, personalExemption, brackets } = state;
  const annualTaxableIncome = Math.max(
    0,
    annualGross - preTaxDeductions - standardDeduction - personalExemption
  );
  const annualTax = applyBrackets(annualTaxableIncome, brackets);
  const perPaycheck = annualTax / 26;

  return {
    annualTax,
    annualTaxableIncome,
    perPaycheck,
    topMarginalRate: state.topMarginalRate,
    standardDeduction,
    personalExemption,
  };
}

/**
 * Full paycheck breakdown for a given set of inputs.
 * All dollar values are per-paycheck.
 *
 * @param {object} params
 * @returns {object} Full per-paycheck breakdown
 */
export function calcPaycheck({
  annualBaseSalary,
  filingStatus = 'single',
  stateCode = 'TX',
  contribution401kPct = 0.05,
  benefitsPerPaycheck = 95,
  exemptionStatus = 'none',    // 'none' | 'federal_exempt' | 'extra_allowance'
  exemptionAllowance = 0,      // dollar amount per paycheck (used with 'extra_allowance')
}) {
  const biweeklyGross = annualBaseSalary / 26;
  const annual401k = annualBaseSalary * contribution401kPct;
  const annualBenefits = benefitsPerPaycheck * 26;

  const federalRaw = calcFederalTax({
    annualGross: annualBaseSalary,
    filingStatus,
    annual401k,
    annualBenefits,
  });

  // Apply W-4 exemption adjustments
  let federalPerPaycheck = federalRaw.perPaycheck;
  if (exemptionStatus === 'federal_exempt') {
    federalPerPaycheck = 0;
  } else if (exemptionStatus === 'extra_allowance') {
    federalPerPaycheck = Math.max(0, federalPerPaycheck - (exemptionAllowance || 0));
  }
  const federal = { ...federalRaw, perPaycheck: federalPerPaycheck };

  const fica = calcFICA({ annualWages: annualBaseSalary });

  const state = calcStateTax({
    stateCode,
    annualGross: annualBaseSalary,
    preTaxDeductions: annual401k + annualBenefits,
  });

  const contribution401kPerPaycheck = annual401k / 26;
  const totalPreTaxDeductions = contribution401kPerPaycheck + benefitsPerPaycheck;
  const netPay = biweeklyGross
    - contribution401kPerPaycheck
    - benefitsPerPaycheck
    - federalPerPaycheck
    - fica.ssPerPaycheck
    - fica.medicarePerPaycheck
    - state.perPaycheck;

  return {
    biweeklyGross,
    contribution401kPerPaycheck,
    benefitsPerPaycheck,
    totalPreTaxDeductions,
    federal,
    fica,
    state,
    netPay,
    // Supplemental rate for commission withholding
    stateSupplementalRate: state.topMarginalRate,
  };
}
