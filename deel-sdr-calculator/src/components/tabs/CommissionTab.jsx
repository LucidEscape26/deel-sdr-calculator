import { useState } from 'react';
import { fmtCurrency, fmtPct, fmtDate } from '../../utils/periodCalc.js';

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-white border border-[#CBD5E1] rounded p-3 text-center min-w-[140px]">
      <div className="text-xs text-[#64748B] uppercase tracking-wide mb-1">{label}</div>
      <div className="text-xl font-bold text-[#1E293B]">{value}</div>
      {sub && <div className="text-xs text-[#64748B] mt-0.5">{sub}</div>}
    </div>
  );
}

const TH = ({ children, className = '' }) => (
  <th className={`px-2 py-2 text-left text-xs font-semibold text-white whitespace-nowrap ${className}`}>{children}</th>
);

const TD = ({ children, className = '' }) => (
  <td className={`px-2 py-1.5 text-sm whitespace-nowrap ${className}`}>{children}</td>
);

function YellowInput({ value, onChange, prefix, suffix, type = 'number', placeholder = '0' }) {
  return (
    <div className="flex items-center gap-0.5">
      {prefix && <span className="text-xs text-[#475569]">{prefix}</span>}
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-24 px-1.5 py-0.5 text-sm bg-[#FEF3C7] border border-[#F59E0B] rounded focus:outline-none focus:ring-1 focus:ring-[#F59E0B] font-mono"
      />
      {suffix && <span className="text-xs text-[#475569]">{suffix}</span>}
    </div>
  );
}

// Current month/quarter for YTD default
const NOW_MONTH = new Date().getMonth() + 1; // 1-based
const NOW_QUARTER = Math.ceil(NOW_MONTH / 3);

export function CommissionTab({ sqoInputs, updateSQO, arrInputs, updateARR, derived }) {
  const { sqoRows, arrRows } = derived;

  const [filterType, setFilterType] = useState('ytd'); // 'month'|'quarter'|'year'|'ytd'
  const [filterMonth, setFilterMonth] = useState(NOW_MONTH);
  const [filterQuarter, setFilterQuarter] = useState(NOW_QUARTER);

  // Filter SQO rows
  const filteredSQORows = sqoRows.filter(row => {
    if (filterType === 'year') return true;
    if (filterType === 'ytd') return row.monthNum <= NOW_MONTH;
    if (filterType === 'month') return row.monthNum === filterMonth;
    if (filterType === 'quarter') return Math.ceil(row.monthNum / 3) === filterQuarter;
    return true;
  });

  // Filter ARR rows
  const filteredARRRows = arrRows.filter(row => {
    if (filterType === 'year') return true;
    if (filterType === 'ytd') return row.quarterNum <= NOW_QUARTER;
    if (filterType === 'month') return row.monthNums.includes(filterMonth);
    if (filterType === 'quarter') return row.quarterNum === filterQuarter;
    return true;
  });

  // Filtered stats
  const filteredGrossSQO = filteredSQORows.reduce((s, r) => s + r.gross, 0);
  const filteredNetSQO = filteredSQORows.reduce((s, r) => s + r.net, 0);
  const filteredGrossARR = filteredARRRows.reduce((s, r) => s + r.total, 0);
  const filteredNetARR = filteredARRRows.reduce((s, r) => s + r.netTotal, 0);

  const validSQO = filteredSQORows.filter(r => r.attainment !== null && r.quota);
  const filteredAvgAttainment = validSQO.length > 0
    ? validSQO.reduce((s, r) => s + r.attainment, 0) / validSQO.length
    : 0;
  const validMult = filteredSQORows.filter(r => r.multiplier !== null && r.quota);
  const filteredAvgMultiplier = validMult.length > 0
    ? validMult.reduce((s, r) => s + r.multiplier, 0) / validMult.length
    : 1.0;

  const validARR = filteredARRRows.filter(r => r.m1Pipeline + r.m2Pipeline + r.m3Pipeline > 0);
  const filteredAvgARR = validARR.length > 0
    ? validARR.reduce((s, r) => s + r.attainment, 0) / validARR.length
    : 0;

  const PILL = 'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer';
  const PILL_ACTIVE = 'bg-[#0284C7] text-white border-[#0284C7]';
  const PILL_INACTIVE = 'bg-white text-[#475569] border-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0284C7]';

  return (
    <div className="p-4 max-w-6xl">
      {/* Header */}
      <div className="bg-[#1E293B] text-white px-4 py-3 mb-4 rounded-t">
        <h2 className="text-lg font-bold">Commission Detail — 2026</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Enter SQO actuals + quota per month. Enter pipeline ($) per month for ARR quarters. All payouts auto-calculate.
        </p>
      </div>

      {/* Dashboard Filter */}
      <div className="flex flex-wrap items-center gap-2 mb-4 p-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded">
        <span className="text-xs text-[#64748B] font-medium mr-1">View:</span>
        <button
          className={`${PILL} ${filterType === 'ytd' ? PILL_ACTIVE : PILL_INACTIVE}`}
          onClick={() => setFilterType('ytd')}
        >YTD</button>
        <button
          className={`${PILL} ${filterType === 'year' ? PILL_ACTIVE : PILL_INACTIVE}`}
          onClick={() => setFilterType('year')}
        >Full Year</button>

        <div className="flex items-center gap-1">
          <button
            className={`${PILL} ${filterType === 'quarter' ? PILL_ACTIVE : PILL_INACTIVE}`}
            onClick={() => setFilterType('quarter')}
          >Quarter</button>
          {filterType === 'quarter' && (
            <select
              value={filterQuarter}
              onChange={e => setFilterQuarter(Number(e.target.value))}
              className="text-xs border border-[#CBD5E1] rounded px-1.5 py-1 bg-white text-[#334155]"
            >
              {[1,2,3,4].map(q => <option key={q} value={q}>Q{q}</option>)}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            className={`${PILL} ${filterType === 'month' ? PILL_ACTIVE : PILL_INACTIVE}`}
            onClick={() => setFilterType('month')}
          >Month</button>
          {filterType === 'month' && (
            <select
              value={filterMonth}
              onChange={e => setFilterMonth(Number(e.target.value))}
              className="text-xs border border-[#CBD5E1] rounded px-1.5 py-1 bg-white text-[#334155]"
            >
              {['January','February','March','April','May','June','July','August','September','October','November','December'].map((m, i) => (
                <option key={m} value={i+1}>{m}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="flex flex-wrap gap-3 mb-6 p-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded">
        <StatCard label="SQO Avg Attainment" value={fmtPct(filteredAvgAttainment)} />
        <StatCard label="ARR Avg Attainment" value={fmtPct(filteredAvgARR)} />
        <StatCard label="SQO Avg Multiplier" value={`${filteredAvgMultiplier.toFixed(2)}x`} />
        <StatCard label="Total Gross Commission" value={fmtCurrency(filteredGrossSQO + filteredGrossARR, 0)} />
        <StatCard label="Total Net Commission" value={fmtCurrency(filteredNetSQO + filteredNetARR, 0)} sub="after supplemental withholding" />
      </div>

      {/* ── SQO Table ── */}
      <div className="mb-8">
        <div className="bg-[#065F46] text-white px-3 py-2 text-sm font-semibold uppercase tracking-wide rounded-t">
          SQO (Sales Qualified Opportunities) — Monthly
        </div>
        <div className="overflow-x-auto border border-[#CBD5E1] rounded-b">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#0284C7]">
                <TH>Month</TH>
                <TH>Period Earned</TH>
                <TH>Pay Date</TH>
                <TH>Ramp</TH>
                <TH>Monthly SQO Variable Salary</TH>
                <TH className="bg-[#F59E0B] text-[#1E293B]">Actual SQOs</TH>
                <TH className="bg-[#F59E0B] text-[#1E293B]">Quota SQOs</TH>
                <TH>Attainment %</TH>
                <TH>Commission Accelerator</TH>
                <TH>Payout by Tier</TH>
                <TH>Net Payout</TH>
              </tr>
            </thead>
            <tbody>
              {filteredSQORows.map((row, idx) => {
                const inputRow = sqoInputs.find(i => i.monthNum === row.monthNum);
                const isOrange = row.is2027;
                const rowBg = isOrange ? 'bg-[#FED7AA]' : (idx % 2 === 0 ? 'bg-white' : 'bg-[#F8FAFC]');

                return (
                  <tr key={row.monthNum} className={`border-b border-[#CBD5E1] ${rowBg}`}>
                    <TD className="font-medium text-[#334155]">{row.month}</TD>
                    <TD className="text-[#475569]">
                      {`1/${row.monthNum}/2026 – ${row.monthNum}/${new Date(2026, row.monthNum, 0).getDate()}/2026`}
                    </TD>
                    <TD className={isOrange ? 'text-[#C2410C] font-medium' : 'text-[#475569]'}>
                      {row.payDateStr} {isOrange && '⚠ 2027'}
                    </TD>
                    <TD>
                      {row.isMonthZero
                        ? <span className="text-[#7C3AED] font-medium text-xs">Month 0</span>
                        : row.isRamp
                          ? `${Math.round(row.rampFraction * 100)}%`
                          : 'Full'
                      }
                    </TD>
                    {/* Always show full monthlySQOTarget (not scaled by ramp) */}
                    <TD className="font-mono">{fmtCurrency(row.monthlySQOTarget)}</TD>
                    <TD>
                      <YellowInput
                        value={inputRow?.actuals ?? ''}
                        onChange={v => updateSQO(row.monthNum, 'actuals', v)}
                        placeholder="0"
                      />
                    </TD>
                    <TD>
                      <YellowInput
                        value={inputRow?.quota ?? ''}
                        onChange={v => updateSQO(row.monthNum, 'quota', v)}
                        placeholder="8"
                      />
                    </TD>
                    <TD className="font-mono">
                      {row.isMonthZero
                        ? <span className="text-[#7C3AED] font-medium text-xs italic">Guaranteed</span>
                        : row.quota ? fmtPct(row.attainment) : '—'
                      }
                    </TD>
                    <TD className="font-mono">
                      {row.isMonthZero
                        ? <span className="text-[#7C3AED] text-xs italic">N/A</span>
                        : row.quota ? `${row.multiplier.toFixed(2)}x` : '—'
                      }
                    </TD>
                    <TD className={`font-mono font-semibold ${row.gross > 0 ? 'text-[#065F46]' : 'text-[#94A3B8]'}`}>
                      {fmtCurrency(row.gross)}
                    </TD>
                    <TD className={`font-mono font-semibold ${row.net > 0 ? 'text-[#0F766E]' : 'text-[#94A3B8]'}`}>
                      {fmtCurrency(row.net)}
                    </TD>
                  </tr>
                );
              })}

              {/* SQO Totals — each value aligned under its column header */}
              <tr className="bg-[#065F46] text-white font-semibold">
                <TD className="text-white">SQO Totals</TD>
                <TD></TD>
                <TD></TD>
                <TD></TD>
                <TD></TD>
                <TD></TD>
                <TD></TD>
                <TD></TD>
                <TD className="text-right text-white text-xs pr-2">Totals →</TD>
                <TD className="font-mono text-white">{fmtCurrency(filteredGrossSQO)}</TD>
                <TD className="font-mono text-white">{fmtCurrency(filteredNetSQO)}</TD>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[#64748B] mt-1 italic">
          Orange rows = pay date falls in 2027. Purple = Month 0 guaranteed payout (100% of monthly target).
          Net payout = Gross × (1 − 22% federal − 6.2% SS − 1.45% Medicare − state supplemental rate).
          Accelerators (bands 2–5) suppressed during ramp months.
        </p>
      </div>

      {/* ── ARR Table ── */}
      <div>
        <div className="bg-[#065F46] text-white px-3 py-2 text-sm font-semibold uppercase tracking-wide rounded-t">
          ARR (Annual Recurring Revenue) — Quarterly
        </div>
        <div className="overflow-x-auto border border-[#CBD5E1] rounded-b">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#0284C7]">
                <TH>Quarter</TH>
                <TH>Month</TH>
                <TH className="bg-[#F59E0B] text-[#1E293B]">Monthly Pipeline ($)</TH>
                <TH className="bg-[#F59E0B] text-[#1E293B]">Quarter Quota ($)</TH>
                <TH>QTD Pipeline</TH>
                <TH>QTD Attainment</TH>
                <TH>Pay Date</TH>
                <TH>Pipeline Payout (Gross)</TH>
                <TH>Net Payout</TH>
              </tr>
            </thead>
            <tbody>
              {filteredARRRows.map((row, qIdx) => {
                const inputRow = arrInputs[row.quarterNum - 1];
                const isOrange = row.is2027;
                const qBg = isOrange ? 'bg-[#FED7AA]' : (qIdx % 2 === 0 ? 'bg-white' : 'bg-[#F8FAFC]');

                const subRows = [
                  {
                    label: row.months[0],
                    field: 'm1',
                    value: inputRow?.m1 ?? '',
                    qtd: row.qtd1,
                    attainment: row.effectivePipelineQuota > 0 ? row.qtd1 / row.effectivePipelineQuota : 0,
                    gross: row.m1,
                    net: row.netM1,
                    isLast: false,
                  },
                  {
                    label: row.months[1],
                    field: 'm2',
                    value: inputRow?.m2 ?? '',
                    qtd: row.qtd2,
                    attainment: row.effectivePipelineQuota > 0 ? row.qtd2 / row.effectivePipelineQuota : 0,
                    gross: row.m2,
                    net: row.netM2,
                    isLast: false,
                  },
                  {
                    label: row.months[2],
                    field: 'm3',
                    value: inputRow?.m3 ?? '',
                    qtd: row.qtd3,
                    attainment: row.effectivePipelineQuota > 0 ? row.qtd3 / row.effectivePipelineQuota : 0,
                    gross: row.m3,
                    net: row.netM3,
                    isLast: true,
                  },
                ];

                return subRows.map((sub, subIdx) => (
                  <tr key={`${row.quarterNum}-${subIdx}`} className={`border-b border-[#CBD5E1] ${sub.isLast ? 'border-b-2 border-b-[#10B981]' : ''} ${qBg}`}>
                    {subIdx === 0 && (
                      <TD rowSpan={3} className="font-semibold text-[#1E293B] align-top pt-3 border-r border-[#CBD5E1]">
                        <div>{row.name}</div>
                        {row.isRamp && (
                          <div className="text-xs text-[#C2410C] mt-0.5 font-normal">
                            Ramp: {Math.round(row.rampFraction * 100)}%
                          </div>
                        )}
                      </TD>
                    )}
                    <TD className="text-[#475569] pl-3">
                      {sub.label}
                      {sub.isLast && (
                        <div className="text-[10px] text-[#065F46] font-medium mt-0.5">
                          Quarter Total: {fmtCurrency(row.total)} gross / {fmtCurrency(row.netTotal)} net
                        </div>
                      )}
                    </TD>
                    <TD>
                      <YellowInput
                        value={sub.value}
                        onChange={v => updateARR(row.quarterNum - 1, sub.field, v)}
                        prefix="$"
                        placeholder="0"
                      />
                    </TD>
                    {/* Quarter Quota — editable, spans first sub-row only visually but we repeat label */}
                    {subIdx === 0 ? (
                      <TD rowSpan={3} className="align-top pt-2 border-r border-[#CBD5E1]">
                        <YellowInput
                          value={inputRow?.quarterlyQuota ?? ''}
                          onChange={v => updateARR(row.quarterNum - 1, 'quarterlyQuota', v)}
                          prefix="$"
                          placeholder={row.effectivePipelineQuota.toLocaleString()}
                        />
                        <div className="text-[10px] text-[#64748B] mt-1">
                          Default: ${row.effectivePipelineQuota.toLocaleString()}
                        </div>
                      </TD>
                    ) : null}
                    <TD className="font-mono">{fmtCurrency(sub.qtd, 0)}</TD>
                    <TD className="font-mono">{fmtPct(sub.attainment)}</TD>
                    {subIdx === 0 && (
                      <TD rowSpan={3} className={`align-top pt-3 border-r border-[#CBD5E1] ${isOrange ? 'text-[#C2410C] font-medium' : 'text-[#475569]'}`}>
                        {row.payDateStr}
                        {isOrange && <div className="text-xs">⚠ 2027</div>}
                      </TD>
                    )}
                    <TD className={`font-mono font-semibold ${sub.gross > 0 ? 'text-[#065F46]' : 'text-[#94A3B8]'}`}>
                      {fmtCurrency(sub.gross)}
                    </TD>
                    <TD className={`font-mono font-semibold ${sub.net > 0 ? 'text-[#0F766E]' : 'text-[#94A3B8]'}`}>
                      {fmtCurrency(sub.net)}
                    </TD>
                  </tr>
                ));
              })}

              {/* ARR Grand Total */}
              <tr className="bg-[#065F46] text-white font-semibold">
                <TD className="text-white">ARR Totals</TD>
                <TD></TD>
                <TD></TD>
                <TD></TD>
                <TD></TD>
                <TD></TD>
                <TD className="text-right text-white text-xs pr-2">Totals →</TD>
                <TD className="font-mono text-white">{fmtCurrency(filteredGrossARR)}</TD>
                <TD className="font-mono text-white">{fmtCurrency(filteredNetARR)}</TD>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[#64748B] mt-1 italic">
          Quarter Quota defaults to ${derived.fullyRampedQuarterlyPipelineQuota?.toLocaleString()} fully ramped — override per quarter with yellow input.
          Payout = linear below 100%, then +2× accelerator on over-attainment. No ceiling cap.
          Net = Gross × (1 − 22% fed − 6.2% SS − 1.45% Medicare − state supplemental).
        </p>
      </div>
    </div>
  );
}
