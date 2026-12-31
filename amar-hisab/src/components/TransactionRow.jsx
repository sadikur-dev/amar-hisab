import React from 'react';
import { ArrowUpRight, ArrowDownLeft, Trash2, FolderKanban, RefreshCw } from 'lucide-react';
import { CATEGORY_MAP, formatBDT, formatDateShort } from '../lib/types';

export function TransactionRow({ tx, projectName, onDelete, showPerson = true }) {
  const isGive = tx.direction === 'give';
  const cat = CATEGORY_MAP[tx.category] || CATEGORY_MAP.other;

  return (
    <div className="group flex items-start gap-3 p-3.5 bg-white rounded-2xl border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-200 transition">
      <div
        className={`mt-0.5 shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
          isGive ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
        }`}
      >
        {isGive ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 text-sm truncate">
              {showPerson ? tx.person : isGive ? 'আমি দিয়েছি' : 'আমি পেয়েছি'}
              {tx.isRepayment && (
                <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 align-middle">
                  <RefreshCw className="w-2.5 h-2.5" /> {isGive ? 'পরিশোধ' : 'ফেরত'}
                </span>
              )}
            </p>
            {tx.note && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{tx.note}</p>}
          </div>

          <div className="text-right shrink-0">
            <p
              className={`font-bold text-sm tabular-nums ${
                isGive ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {isGive ? '-' : '+'}
              {formatBDT(tx.amount)}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">{formatDateShort(tx.date)}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${cat.color}`}>
              {cat.label}
            </span>
            {showPerson && (
              <span className="text-[11px] text-slate-400">
                {isGive ? 'দিয়েছি' : 'পেয়েছি'}
              </span>
            )}
            {projectName && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 bg-teal-50 border border-teal-100 px-2 py-0.5 rounded-full">
                <FolderKanban className="w-3 h-3" />
                {projectName}
              </span>
            )}
          </div>

          {onDelete && (
            <button
              onClick={() => onDelete(tx.id)}
              title="মুছে ফেলুন"
              className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
