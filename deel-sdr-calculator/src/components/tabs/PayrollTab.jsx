import { fmtCurrency, fmtDate } from '../../utils/periodCalc.js';

const TH = ({ children, className = '' }) => (
  <th className={`px-2 py-2 text-left text-xs font-semibold text-white whitespace-nowrap sticky top-0 z-10 ${className}`}>{children}</th>
);

function TD({ children, className = '', bold }) {
  return (
    <td className={`px-2 py-1.5 text-xs whitespace-nowrap font-mono ${bold ? 'font-bold' : ''} ${className}`}>
      {children}
    </td>
  );
}

function fmtC(v) {
  if (!v || v === 0) return '—';
  return fmtCurrency(v);
}

export function PayrollTab({ derived, inputs }) {
  const { payrollRows, yearTotals, monthlyTotals } = derived;

  // Track which is the last period of each calendar month for monthly total display
  const monthLastPeriod = {};
  payrollRows.forEach((row, idx) => {
    const key = `${row.payDate.getFullYear()}-${row.payDate.getMonth()}`;
    monthLastPeriod[key] = idx;
  });

  return (
    <div className="p-4">
      {/* Header */}
      <div className="bg-[#1E293B] text-white px-4 py-3 mb-4 rounded-t">
        <h2 className="text-lg font-bold">Payroll Schedule — 2026</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          26 biweekly pay periods. Commissions deposited on pay date matching Commission Detail.
          All values calculated — no editable fields in this tab.
        </p>
      </div>

      <div className="overflow-x-auto border border-[#CBD5E1] rounded">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[#1E293B]">
              <TH>#</TH>
              <TH>Period Start</TH>
              <TH>Period End</TH>
              <TH>Pay Date</TH>
              <TH>Hours</TH>
              <TH>Gross Pay</TH>
              <TH className="text-[#FCA5A5]">(−) 401k</TH>
              <TH className="text-[#FCA5A5]">(−) Benefits</TH>
              <TH className="text-[#FCA5A5]">(−) Fed Tax</TH>
              <TH className="text-[#FCA5A5]">(−) SS</TH>
              <TH className="text-[#FCA5A5]">(−) Medicare</TH>
              <TH className="text-[#FCA5A5]">(−) State Tax</TH>
              <TH className="text-[#86EFAC]">SQO Gross</TH>
              <TH className="text-[#86EFAC]">ARR Gross</TH>
              <TH className="text-[#FCA5A5]">(−) Comm. Tax</TH>
              <TH className="bg-[#0284C7] text-white">NET PAYCHECK</TH>
              <TH className="bg-[#7C3AED] text-white">Monthly Net</TH>
            </tr>
          </thead>
          <tbody>
            {payrollRows.map((row, idx) => {
              const monthKey = `${row.payDate.getFullYear()}-${row.payDate.getMonth()}`;
              const isLastOfMonth = monthLastPeriod[monthKey] === idx;
              const monthlyNet = isLastOfMonth ? monthlyTotals[monthKey] : null;
              const monthName = isLastOfMonth
                ? row.payDate.toLocaleString('en-US', { month: 'long' })
                : null;

              let rowClass = '';
              if (row.isBeforeStart) {
                rowClass = 'bg-[#FED7AA] opacity-70';
              } else if (row.hasCommission) {
                rowClass = 'bg-[#D1FAE5]';
              } else if (idx % 2 === 0) {
                rowClass = 'bg-white';
              } else {
                rowClass = 'bg-[#F8FAFC]';
              }

              return (
                <tr key={`period-${idx}`} className={`border-b border-[#CBD5E1] ${rowClass}`}>
                  <TD className="text-[#475569]">{row.periodNum}</TD>
                  <TD className="text-[#475569]">{fmtDate(row.periodStart)}</TD>
                  <TD className="text-[#475569]">{fmtDate(row.periodEnd)}</TD>
                  <TD className="text-[#334155] font-medium">{fmtDate(row.payDate)}</TD>
                  <TD className={row.hours < 80 && row.hours > 0 ? 'text-[#C2410C]' : ''}>
                    {row.isBeforeStart ? '0' : row.hours}
                  </TD>
                  <TD className="text-[#1E293B]">{fmtC(row.grossPay)}</TD>
                  <TD className="text-[#EF4444]">{row.deduct401k > 0 ? `(${fmtCurrency(row.deduct401k)})` : '—'}</TD>
                  <TD className="text-[#EF4444]">{row.deductBenefits > 0 ? `(${fmtCurrency(row.deductBenefits)})` : '—'}</TD>
                  <TD className="text-[#EF4444]">{row.deductFederal > 0 ? `(${fmtCurrency(row.deductFederal)})` : '—'}</TD>
                  <TD className="text-[#EF4444]">{row.deductSS > 0 ? `(${fmtCurrency(row.deductSS)})` : '—'}</TD>
                  <TD className="text-[#EF4444]">{row.deductMedicare > 0 ? `(${fmtCurrency(row.deductMedicare)})` : '—'}</TD>
                  <TD className="text-[#EF4444]">{row.deductState > 0 ? `(${fmtCurrency(row.deductState)})` : '—'}</TD>
                  <TD className={row.sqoGross > 0 ? 'text-[#065F46] font-semibold' : 'text-[#94A3B8]'}>
                    {row.sqoGross > 0 ? fmtCurrency(row.sqoGross) : '—'}
                  </TD>
                  <TD className={row.arrGross > 0 ? 'text-[#065F46] font-semibold' : 'text-[#94A3B8]'}>
                    {row.arrGross > 0 ? fmtCurrency(row.arrGross) : '—'}
                  </TD>
                  <TD className={row.commissionTax > 0 ? 'text-[#EF4444]' : 'text-[#94A3B8]'}>
                    {row.commissionTax > 0 ? `(${fmtCurrency(row.commissionTax)})` : '—'}
                  </TD>
                  <TD bold className="bg-[#EFF6FF] text-[#1E40AF] text-right">
                    {row.isBeforeStart ? '—' : fmtCurrency(row.netPaycheck)}
                  </TD>
                  <TD className="bg-[#EDE9FE] text-[#5B21B6] font-bold text-right">
                    {isLastOfMonth ? (
                      <div className="text-center">
                        <div className="text-[#7C3AED] text-[10px] font-medium leading-tight">{monthName}</div>
                        <div>{fmtCurrency(monthlyNet)}</div>
                      </div>
                    ) : ''}
                  </TD>
                </tr>
              );
            })}

            {/* Year Totals — each value aligned directly under its column header */}
            <tr className="bg-[#1E293B] text-white font-bold border-t-2 border-[#0284C7]">
              <TD colSpan={5} className="text-white text-right pr-2">YEAR TOTALS →</TD>
              <TD className="text-white">{fmtCurrency(yearTotals.grossPay)}</TD>
              <TD className="text-[#FCA5A5]">({fmtCurrency(yearTotals.deduct401k)})</TD>
              <TD className="text-[#FCA5A5]">({fmtCurrency(yearTotals.deductBenefits)})</TD>
              <TD className="text-[#FCA5A5]">({fmtCurrency(yearTotals.deductFederal)})</TD>
              <TD className="text-[#FCA5A5]">({fmtCurrency(yearTotals.deductSS)})</TD>
              <TD className="text-[#FCA5A5]">({fmtCurrency(yearTotals.deductMedicare)})</TD>
              <TD className="text-[#FCA5A5]">({fmtCurrency(yearTotals.deductState)})</TD>
              <TD className="text-[#86EFAC]">{fmtCurrency(yearTotals.sqoGross)}</TD>
              <TD className="text-[#86EFAC]">{fmtCurrency(yearTotals.arrGross)}</TD>
              <TD className="text-[#FCA5A5]">({fmtCurrency(yearTotals.commissionTax)})</TD>
              <TD className="text-[#93C5FD] text-right">{fmtCurrency(yearTotals.netPaycheck)}</TD>
              <TD></TD>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mt-3 text-xs text-[#475569]">
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#D1FAE5] border border-[#10B981]"></div>
          <span>Commission deposited</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#FED7AA] border border-[#F97316]"></div>
          <span>Before start date</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#EDE9FE] border border-[#7C3AED]"></div>
          <span>Monthly net total</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-[#EFF6FF] border border-[#0284C7]"></div>
          <span>Net paycheck</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#64748B]">
          <span>SQO/ARR Gross = pre-tax commission. (−) Comm. Tax = 22% fed + 6.2% SS + 1.45% Medicare + state supplemental rate.</span>
        </div>
      </div>
    </div>
  );
}
