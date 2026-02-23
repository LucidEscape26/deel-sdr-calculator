import { STATE_TAX_RATES } from '../../data/stateTaxRates.js';

function fmtRate(r) {
  if (!r) return '—';
  return `${(r * 100).toFixed(2)}%`;
}

function fmtDollar(v) {
  if (!v) return '—';
  return `$${v.toLocaleString()}`;
}

export function TaxTablesTab() {
  return (
    <div className="p-4">
      {/* Header */}
      <div className="bg-[#1E293B] text-white px-4 py-3 mb-4 rounded-t">
        <h2 className="text-lg font-bold">State Tax Tables — 2025 Reference</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Read-only reference. All 50 states + DC. Data automatically applied when you select a state in the Inputs tab.
        </p>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mb-3 text-xs text-[#475569]">
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#CCFBF1] border border-[#0D9488]"></div>
          <span>No income tax</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#EFF6FF] border border-[#CBD5E1]"></div>
          <span>Flat rate</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-white border border-[#CBD5E1]"></div>
          <span>Progressive brackets</span>
        </div>
      </div>

      <div className="overflow-x-auto border border-[#CBD5E1] rounded">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[#1E293B] text-white sticky top-0 z-10">
              <th className="px-2 py-2 text-left whitespace-nowrap">Code</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">State</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">Type</th>
              <th className="px-2 py-2 text-right whitespace-nowrap">Std Deduction</th>
              <th className="px-2 py-2 text-right whitespace-nowrap">Personal Exempt</th>
              <th className="px-2 py-2 text-right whitespace-nowrap">Top Rate</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">Brackets (Rate: up to $)</th>
              <th className="px-2 py-2 text-left">Notes</th>
            </tr>
          </thead>
          <tbody>
            {STATE_TAX_RATES.map((state, idx) => {
              let rowBg = '';
              if (state.noTax) {
                rowBg = 'bg-[#CCFBF1]';
              } else if (state.flat) {
                rowBg = 'bg-[#EFF6FF]';
              } else {
                rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-[#F8FAFC]';
              }

              const bracketStr = state.noTax
                ? 'No tax'
                : state.brackets.map(b => {
                    const cap = b.max === Infinity ? '∞' : `$${b.max.toLocaleString()}`;
                    return `${fmtRate(b.rate)} to ${cap}`;
                  }).join(' | ');

              return (
                <tr key={state.code} className={`border-b border-[#CBD5E1] ${rowBg}`}>
                  <td className="px-2 py-1.5 font-bold text-[#0284C7]">{state.code}</td>
                  <td className="px-2 py-1.5 text-[#1E293B] whitespace-nowrap">{state.name}</td>
                  <td className="px-2 py-1.5 whitespace-nowrap">
                    {state.noTax ? (
                      <span className="px-1.5 py-0.5 rounded text-xs bg-[#0D9488] text-white">No Tax</span>
                    ) : state.flat ? (
                      <span className="px-1.5 py-0.5 rounded text-xs bg-[#0284C7] text-white">Flat</span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-xs bg-[#475569] text-white">Progressive</span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-[#334155]">
                    {fmtDollar(state.standardDeduction)}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-[#334155]">
                    {fmtDollar(state.personalExemption)}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono font-semibold text-[#1E293B]">
                    {state.noTax ? '0%' : fmtRate(state.topMarginalRate)}
                  </td>
                  <td className="px-2 py-1.5 text-[#475569] max-w-xs truncate">
                    {bracketStr}
                  </td>
                  <td className="px-2 py-1.5 text-[#64748B] max-w-xs">
                    {state.notes}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-[#64748B] mt-3 italic">
        Data sourced from state revenue departments. Standard deductions and brackets reflect 2025 tax year.
        Some states use credit-based systems (UT, IL) approximated here as exemptions.
        Local/city taxes (NYC, MD county, IN county) are not included.
      </p>
    </div>
  );
}
