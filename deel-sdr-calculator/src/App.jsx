import { useState } from 'react';
import { usePayrollState } from './hooks/usePayrollState.js';
import { InputsTab } from './components/tabs/InputsTab.jsx';
import { CommissionTab } from './components/tabs/CommissionTab.jsx';
import { PayrollTab } from './components/tabs/PayrollTab.jsx';
import { TaxTablesTab } from './components/tabs/TaxTablesTab.jsx';

const TABS = [
  { id: 'inputs', label: '① Inputs' },
  { id: 'commission', label: '② Commission Detail' },
  { id: 'payroll', label: '③ Payroll Schedule 2026' },
  { id: 'tax-tables', label: '④ Tax Tables' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('inputs');
  const state = usePayrollState();

  return (
    <div className="min-h-screen bg-[#F1F5F9] font-sans">
      <header className="bg-[#1E293B] text-white shadow-lg">
        <div className="max-w-screen-xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#0284C7] rounded p-1.5">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4 19h16a2 2 0 002-2V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight">Deel SDR Payroll &amp; Commission Calculator</h1>
              <p className="text-xs text-slate-400">2026 · Biweekly · Based on 2025 Tax Year Rates</p>
            </div>
          </div>
          <div className="text-xs text-slate-400 text-right hidden sm:block">
            <div>Base: <span className="text-white font-mono">${(state.inputs.annualBaseSalary || 0).toLocaleString()}/yr</span></div>
            <div>OTE: <span className="text-white font-mono">${(state.inputs.annualOTE || 0).toLocaleString()}/yr</span></div>
          </div>
        </div>
      </header>

      <nav className="bg-[#0F172A] border-b border-[#1E293B]">
        <div className="max-w-screen-xl mx-auto px-4 flex gap-0">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'border-[#0284C7] text-[#38BDF8] bg-[#1E293B]'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-[#1E293B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="max-w-screen-xl mx-auto">
        {activeTab === 'inputs' && (
          <InputsTab
            inputs={state.inputs}
            updateInput={state.updateInput}
            derived={state.derived}
          />
        )}
        {activeTab === 'commission' && (
          <CommissionTab
            sqoInputs={state.sqoInputs}
            updateSQO={state.updateSQO}
            arrInputs={state.arrInputs}
            updateARR={state.updateARR}
            derived={state.derived}
          />
        )}
        {activeTab === 'payroll' && (
          <PayrollTab
            derived={state.derived}
            inputs={state.inputs}
          />
        )}
        {activeTab === 'tax-tables' && (
          <TaxTablesTab />
        )}
      </main>

      <footer className="mt-8 pb-6 text-center text-xs text-[#94A3B8]">
        Deel SDR Payroll Calculator · 2025 IRS brackets (Rev. Proc. 2024-40) + One Big Beautiful Bill std deductions ·
        FICA 2025 SS wage base $176,100 · For estimation purposes only — not tax advice
      </footer>
    </div>
  );
}
