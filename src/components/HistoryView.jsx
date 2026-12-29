import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import { CATEGORIES } from '../lib/types';
import { TransactionRow } from './TransactionRow';

export function HistoryView({ transactions, projectMap, onDeleteTx }) {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...transactions]
      .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))
      .filter((tx) => {
        if (catFilter !== 'all' && tx.category !== catFilter) return false;
        if (!q) return true;
        const projName = (projectMap[tx.projectId] || '').toLowerCase();
        return (
          String(tx.person || '').toLowerCase().includes(q) ||
          String(tx.note || '').toLowerCase().includes(q) ||
          projName.includes(q) ||
          String(tx.date || '').includes(q)
        );
      });
  }, [transactions, query, catFilter, projectMap]);

  return (
    <div className="space-y-4 pb-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="relative lg:flex-1 lg:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নাম, নোট, তারিখ বা কার্ড খুঁজুন..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setCatFilter('all')}
          className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
            catFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-200'
          }`}
        >
          সব ({transactions.length})
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCatFilter(c.id)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              catFilter === c.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 lg:gap-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            কোনো লেনদেন পাওয়া যায়নি।
          </div>
        ) : (
          filtered.map((tx) => (
            <TransactionRow
              key={tx.id}
              tx={tx}
              projectName={projectMap[tx.projectId]}
              onDelete={onDeleteTx}
            />
          ))
        )}
      </div>
    </div>
  );
}
