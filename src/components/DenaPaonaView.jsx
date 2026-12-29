import React, { useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { formatBDT } from '../lib/types';
import { TransactionRow } from './TransactionRow';

export function DenaPaonaView({
  ledger,
  projectMap,
  onRepay,
  onQuickEntryForPerson,
  onDeleteTx,
}) {
  const [filter, setFilter] = useState('active'); // 'active' | 'receivable' | 'payable' | 'all'
  const [expanded, setExpanded] = useState(null);

  const activeCount = ledger.people.filter((p) => p.net !== 0).length;

  const filtered = ledger.people.filter((p) => {
    if (filter === 'active') return p.net !== 0;
    if (filter === 'receivable') return p.net > 0;
    if (filter === 'payable') return p.net < 0;
    return true;
  });

  return (
    <div className="space-y-4 pb-4">
      {/* Top Green / Red Summary */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => setFilter(filter === 'receivable' ? 'all' : 'receivable')}
          className={`text-left rounded-2xl p-4 border transition ${
            filter === 'receivable'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-600/20'
              : 'bg-emerald-50 text-emerald-900 border-emerald-200'
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold opacity-90">
            <TrendingUp className="w-4 h-4" />
            আমি পাবো
          </div>
          <p className="text-xl font-extrabold mt-1.5 tabular-nums">
            {formatBDT(ledger.totalReceivable)}
          </p>
        </button>

        <button
          onClick={() => setFilter(filter === 'payable' ? 'all' : 'payable')}
          className={`text-left rounded-2xl p-4 border transition ${
            filter === 'payable'
              ? 'bg-rose-600 text-white border-rose-600 shadow-lg shadow-rose-600/20'
              : 'bg-rose-50 text-rose-900 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold opacity-90">
            <TrendingDown className="w-4 h-4" />
            আমি দেবো
          </div>
          <p className="text-xl font-extrabold mt-1.5 tabular-nums">
            {formatBDT(ledger.totalPayable)}
          </p>
        </button>
      </div>

      {/* Clear Rule Note */}
      <p className="text-[11px] text-slate-600 bg-slate-100/90 border border-slate-200/70 rounded-xl px-3 py-2 leading-relaxed">
        শুধু <b>ধার</b> হিসেবে দেওয়া/নেওয়া টাকা এখানে দেনা-পাওনায় যোগ হয়। <b>গিফট</b>, <b>দায়িত্ব</b> (আম্মু/ভাই), <b>বাড়ির খরচ</b> বা <b>অন্যান্য</b> টাকা পাওনা হিসেবে যোগ হয় না।
      </p>

      {/* Filter Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'active', label: `বাকি আছে (${activeCount})` },
          { id: 'receivable', label: 'আমি পাবো' },
          { id: 'payable', label: 'আমি দেবো' },
          { id: 'all', label: `সবাই (${ledger.people.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              filter === tab.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* People Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4 lg:items-start">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center">
            <p className="text-sm text-slate-500">এই ক্যাটাগরিতে কোনো দেনা-পাওনা নেই।</p>
          </div>
        ) : (
          filtered.map((p) => {
            const isOpen = expanded === p.person;
            const theyOweMe = p.net > 0;
            const iOweThem = p.net < 0;

            return (
              <div
                key={p.person}
                className={`rounded-2xl bg-white border overflow-hidden transition ${
                  theyOweMe
                    ? 'border-emerald-200 shadow-xs'
                    : iOweThem
                    ? 'border-rose-200 shadow-xs'
                    : 'border-slate-100'
                }`}
              >
                {/* Header row */}
                <button
                  onClick={() => setExpanded(isOpen ? null : p.person)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-base shrink-0 ${
                        theyOweMe
                          ? 'bg-emerald-100 text-emerald-700'
                          : iOweThem
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {p.person.slice(0, 1)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{p.person}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {p.txCount}টি এন্ট্রি
                        {p.responsibilityGiven > 0 && ` • দায়িত্ব ${formatBDT(p.responsibilityGiven)}`}
                        {p.giftGiven > 0 && ` • গিফট ${formatBDT(p.giftGiven)}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      {theyOweMe && (
                        <>
                          <p className="text-[11px] font-semibold text-emerald-600">আমি পাবো</p>
                          <p className="text-base font-extrabold text-emerald-600 tabular-nums">
                            {formatBDT(p.net)}
                          </p>
                        </>
                      )}
                      {iOweThem && (
                        <>
                          <p className="text-[11px] font-semibold text-rose-600">আমি দেবো</p>
                          <p className="text-base font-extrabold text-rose-600 tabular-nums">
                            {formatBDT(Math.abs(p.net))}
                          </p>
                        </>
                      )}
                      {!theyOweMe && !iOweThem && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          ক্লিয়ার
                        </span>
                      )}
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {/* Quick Repay Action Bar (always visible when balance != 0) */}
                {(theyOweMe || iOweThem) && (
                  <div className="px-4 pb-3 flex gap-2">
                    <button
                      onClick={() => onRepay(p)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                        theyOweMe
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-rose-600 hover:bg-rose-700 text-white'
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {theyOweMe ? 'ফেরত নিন' : 'পরিশোধ করুন'}
                    </button>
                    <button
                      onClick={() => onQuickEntryForPerson(p.person)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 transition"
                    >
                      <Plus className="w-3.5 h-3.5" /> নতুন
                    </button>
                  </div>
                )}

                {/* Expanded History */}
                {isOpen && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 bg-slate-50/60 space-y-2">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                      {p.person}-এর সব লেনদেন
                    </p>
                    {p.transactions.map((tx) => (
                      <TransactionRow
                        key={tx.id}
                        tx={tx}
                        projectName={projectMap[tx.projectId]}
                        showPerson={false}
                        onDelete={onDeleteTx}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
