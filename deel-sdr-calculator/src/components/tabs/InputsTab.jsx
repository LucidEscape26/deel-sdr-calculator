import { InputRow } from '../shared/InputRow.jsx';
import { CalcRow } from '../shared/CalcRow.jsx';
import { SectionHeader } from '../shared/SectionHeader.jsx';
import { fmtCurrency, fmtPct } from '../../utils/periodCalc.js';
import { STATE_TAX_RATES } from '../../data/stateTaxRates.js';

const FILING_STATUS_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'mfj', label: 'Married Filing Jointly' },
  { value: 'mfs', label: 'Married Filing Separately' },
  { value: 'hoh', label: 'Head of Household' },
];

const EXEMPTION_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'federal_exempt', label: 'Exempt from Federal Withholding' },
  { value: 'extra_allowance', label: 'Claim Additional Allowance' },
];

const STATE_OPTIONS = STATE_TAX_RATES.map(s => ({
  value: s.code,
  label: `${s.code} — ${s.name}`,
}));

export function InputsTab({ inputs, updateInput, derived }) {
  const { federal, stateInfo } = derived;

  return (
    <div className="p-4 max-w-4xl">
      {/* Header */}
      <div className="bg-[#1E293B] text-white px-4 py-3 mb-4 rounded-t">
        <h2 className="text-lg font-bold">Payroll Calculator — Inputs</h2>
        <p className="text-xs text-slate-400 mt-0.5">Yellow cells are editable. All other values are calculated automatically.</p>
      </div>

      <table className="w-full border border-[#CBD5E1] rounded text-sm">
        <thead>
          <tr className="bg-[#1E293B] text-white text-xs">
            <th className="px-3 py-2 text-left w-56">Field</th>
            <th className="px-3 py-2 text-left w-48">Value</th>
            <th className="px-3 py-2 text-left">Notes</th>
          </tr>
        </thead>
        <tbody>
          {/* ── User Inputs ── */}
          <SectionHeader color="blue">User Inputs</SectionHeader>

          <InputRow
            label="Annual Base Salary"
            prefix="$"
            value={inputs.annualBaseSalary}
            onChange={v => updateInput('annualBaseSalary', Number(v) || 0)}
            type="number"
            min={0}
            step={1000}
            description="Drives gross pay and all tax calculations"
          />
          <InputRow
            label="Annual OTE"
            prefix="$"
            value={inputs.annualOTE}
            onChange={v => updateInput('annualOTE', Number(v) || 0)}
            type="number"
            min={0}
            step={1000}
            description="Total compensation at 100% attainment"
          />
          <InputRow
            label="State"
            value={inputs.stateCode}
            onChange={v => updateInput('stateCode', v)}
            options={STATE_OPTIONS}
            description="Drives state income tax calculations"
          />
          <InputRow
            label="Start Date"
            value={inputs.startDate}
            onChange={v => updateInput('startDate', v)}
            type="date"
            description="Controls partial first-paycheck proration"
          />
          <InputRow
            label="Federal Filing Status"
            value={inputs.filingStatus}
            onChange={v => updateInput('filingStatus', v)}
            options={FILING_STATUS_OPTIONS}
            description="Determines standard deduction and bracket table"
          />
          <InputRow
            label="Exemption Status"
            value={inputs.exemptionStatus}
            onChange={v => updateInput('exemptionStatus', v)}
            options={EXEMPTION_OPTIONS}
            description="W-4 federal withholding exemption"
          />
          {inputs.exemptionStatus === 'extra_allowance' && (
            <InputRow
              label="Additional Allowance / Paycheck"
              prefix="$"
              value={inputs.exemptionAllowance}
              onChange={v => updateInput('exemptionAllowance', Number(v) || 0)}
              type="number"
              min={0}
              step={10}
              description="Reduces per-paycheck federal withholding (floor $0)"
            />
          )}
          <InputRow
            label="401(k) Contribution"
            value={inputs.contribution401kPct}
            onChange={v => updateInput('contribution401kPct', Number(v) || 0)}
            type="number"
            min={0}
            max={100}
            step={0.5}
            suffix="%"
            description="Pre-tax, applied to base salary"
          />
          <InputRow
            label="Benefits per Paycheck"
            prefix="$"
            value={inputs.benefitsPerPaycheck}
            onChange={v => updateInput('benefitsPerPaycheck', Number(v) || 0)}
            type="number"
            min={0}
            step={5}
            description="Health/dental/vision — pre-tax deduction"
          />

          {/* ── Compensation ── */}
          <SectionHeader color="blue">Compensation Targets</SectionHeader>

          <CalcRow label="Variable Target" value={fmtCurrency(derived.variableTarget)} description="OTE − Base Salary" />
          <CalcRow label="SQO Annual Target (75%)" value={fmtCurrency(derived.sqoAnnualTarget)} description="Variable × 75%" />
          <CalcRow label="ARR Annual Target (25%)" value={fmtCurrency(derived.arrAnnualTarget)} description="Variable × 25%" />
          <CalcRow label="Monthly SQO Target" value={fmtCurrency(derived.monthlySQOTarget)} description="SQO Annual ÷ 12" />
          <CalcRow label="Quarterly ARR Target" value={fmtCurrency(derived.quarterlyARRTarget)} description="ARR Annual ÷ 4" />
          <CalcRow label="Pay Periods per Year" value="26" description="Biweekly" />
          <CalcRow label="Biweekly Gross Pay" value={fmtCurrency(derived.biweeklyGross)} description="Base ÷ 26" />

          {/* ── Pre-Tax Deductions ── */}
          <SectionHeader color="blue">Pre-Tax Deductions per Paycheck</SectionHeader>

          <CalcRow label="401(k) per Paycheck" value={fmtCurrency(derived.contribution401kPerPaycheck)} description={`${inputs.contribution401kPct}% × Base ÷ 26`} />
          <CalcRow label="Benefits per Paycheck" value={fmtCurrency(inputs.benefitsPerPaycheck)} description="Health/dental/vision" />
          <CalcRow label="Total Pre-Tax Deductions" value={fmtCurrency(derived.totalPreTaxDeductions)} bold description="401k + Benefits" />

          {/* ── Federal Tax ── */}
          <SectionHeader color="blue">Federal Income Tax (Annualized Method)</SectionHeader>

          <CalcRow label="Biweekly Taxable Income" value={fmtCurrency(derived.biweeklyGross - derived.totalPreTaxDeductions)} description="Gross − Pre-Tax Deductions" />
          <CalcRow label="Annual Equivalent (Gross)" value={fmtCurrency(inputs.annualBaseSalary)} description="Base salary" />
          <CalcRow label="Annual Pre-Tax Deductions" value={fmtCurrency(derived.annual401k + derived.annualBenefits)} description="401k + Benefits × 26" />
          <CalcRow label="Standard Deduction" value={fmtCurrency(federal.federal.stdDeduction)} description={`2025 — ${inputs.filingStatus}`} />
          <CalcRow label="Annual Taxable Income" value={fmtCurrency(federal.federal.annualTaxableIncome)} description="Gross − Pre-Tax − Std Deduction" />
          <CalcRow label="Annual Federal Income Tax" value={fmtCurrency(federal.federal.annualTax)} description="Progressive 2025 brackets" />
          <CalcRow label="Federal Tax per Paycheck" value={fmtCurrency(federal.federal.perPaycheck)} bold description="Annual ÷ 26" />

          {/* ── FICA ── */}
          <SectionHeader color="blue">FICA (Social Security + Medicare)</SectionHeader>

          <CalcRow label="SS Rate" value="6.2%" description="On wages up to $176,100 (2025)" />
          <CalcRow label="Medicare Rate" value="1.45%" description="No wage cap; +0.9% over $200k" />
          <CalcRow label="Social Security per Paycheck" value={fmtCurrency(federal.fica.ssPerPaycheck)} description="SS Annual ÷ 26" />
          <CalcRow label="Medicare per Paycheck" value={fmtCurrency(federal.fica.medicarePerPaycheck)} description="Medicare Annual ÷ 26" />
          <CalcRow label="Total FICA per Paycheck" value={fmtCurrency(federal.fica.totalPerPaycheck)} bold description="SS + Medicare" />

          {/* ── State Tax ── */}
          <SectionHeader color="blue">State Income Tax — {inputs.stateCode}</SectionHeader>

          {stateInfo.noTax ? (
            <CalcRow label="State Income Tax" value="$0.00" description={`${stateInfo.name} has no state income tax`} />
          ) : (
            <>
              <CalcRow label="Standard Deduction" value={fmtCurrency(federal.state.standardDeduction)} description="Single filer" />
              <CalcRow label="Personal Exemption" value={fmtCurrency(federal.state.personalExemption)} description="Single filer" />
              <CalcRow label="Annual State Taxable Income" value={fmtCurrency(federal.state.annualTaxableIncome)} description="Gross − Pre-Tax − Std Ded − Personal Exempt" />
              <CalcRow label="Annual State Income Tax" value={fmtCurrency(federal.state.annualTax)} description="Progressive state brackets" />
              <CalcRow label="State Tax per Paycheck" value={fmtCurrency(federal.state.perPaycheck)} bold description="Annual ÷ 26" />
              <CalcRow label="State Supplemental Rate" value={fmtPct(stateInfo.topMarginalRate || 0)} description="Used for commission withholding" />
            </>
          )}

          {/* ── Paycheck Summary ── */}
          <SectionHeader color="dark">Regular Paycheck Summary (Base Only)</SectionHeader>

          <CalcRow label="Gross Pay" value={fmtCurrency(derived.biweeklyGross)} />
          <CalcRow label="(−) 401(k)" value={`(${fmtCurrency(derived.contribution401kPerPaycheck)})`} indent />
          <CalcRow label="(−) Benefits" value={`(${fmtCurrency(inputs.benefitsPerPaycheck)})`} indent />
          <CalcRow label="(−) Federal Income Tax" value={`(${fmtCurrency(federal.federal.perPaycheck)})`} indent />
          <CalcRow label="(−) Social Security" value={`(${fmtCurrency(federal.fica.ssPerPaycheck)})`} indent />
          <CalcRow label="(−) Medicare" value={`(${fmtCurrency(federal.fica.medicarePerPaycheck)})`} indent />
          <CalcRow label="(−) State Income Tax" value={`(${fmtCurrency(federal.state.perPaycheck)})`} indent />
          <CalcRow
            label="NET TAKE-HOME PAY"
            value={fmtCurrency(federal.netPay)}
            bold
            highlight="net"
            description="Base pay only — commissions shown in Payroll Schedule"
          />
        </tbody>
      </table>
    </div>
  );
}
