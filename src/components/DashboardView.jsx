import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  Gift,
  HeartHandshake,
  ChevronRight,
  Plus,
  Cloud,
  CloudOff,
  RefreshCw,
} from 'lucide-react';
import { formatBDT, PROJECT_COLORS } from '../lib/types';
import { ProjectIcon } from './ProjectIcon';
import { TransactionRow } from './TransactionRow';

export function DashboardView({
  ledger,
  stats,
  projectSummaries,
  recentTransactions,
  projectMap,
  sheetsUrl,
  isOnline = true,
  pendingSync = false,
  syncStatus = 'idle',
  lastSync,
  onSyncNow,
  onOpenEntry,
  onNavigate,
  onSelectProject,
  onDeleteTx,
}) {
  return (
    <div className="space-y-5 lg:space-y-6 pb-4">
      {/* Top Row: Hero Balance + Responsibility/Gift Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5">
        {/* Main Hero Balance Card */}
        <div className="lg:col-span-8 rounded-3xl bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-600 p-5 lg:p-6 text-white shadow-xl shadow-teal-700/15 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs lg:text-sm font-medium text-teal-100">নেট দেনা-পাওনা অবস্থান</p>
              <button
                type="button"
                onClick={() => (sheetsUrl ? onSyncNow?.() : onNavigate('settings'))}
                disabled={syncStatus === 'syncing'}
                title={
                  sheetsUrl
                    ? 'Google Sheet-এর সাথে এখনই সিঙ্ক করুন'
                    : 'সেটিংসে গিয়ে Google Sheet কানেক্ট করুন'
                }
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full border transition cursor-pointer active:scale-95 ${
                  !isOnline
                    ? 'bg-amber-400/20 text-amber-100 border-amber-300/30'
                    : syncStatus === 'error'
                    ? 'bg-rose-500 text-white border-rose-300 hover:bg-rose-600 shadow-xs'
                    : sheetsUrl
                    ? pendingSync
                      ? 'bg-amber-400 text-slate-900 border-amber-300 hover:bg-amber-300 shadow-xs'
                      : 'bg-white/20 hover:bg-white/30 text-white border-white/25'
                    : 'bg-rose-500/90 hover:bg-rose-600 text-white border-rose-300/70'
                }`}
              >
                {syncStatus === 'syncing' ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : !isOnline ? (
                  <CloudOff className="w-3.5 h-3.5" />
                ) : sheetsUrl ? (
                  <RefreshCw className="w-3.5 h-3.5" />
                ) : (
                  <Cloud className="w-3.5 h-3.5" />
                )}
                <span>
                  {syncStatus === 'syncing'
                    ? 'সিঙ্ক হচ্ছে...'
                    : !isOnline
                    ? 'অফলাইন'
                    : syncStatus === 'error'
                    ? 'কানেক্ট হয়নি'
                    : sheetsUrl
                    ? pendingSync
                      ? 'সিঙ্ক করুন'
                      : 'সিঙ্ক'
                    : 'Sheet কানেক্ট করুন'}
                </span>
              </button>
            </div>
            {lastSync && sheetsUrl && (
              <p className="text-[10px] text-teal-100/80 mt-1 text-right">
                সর্বশেষ সিঙ্ক: {new Date(lastSync).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
              </p>
            )}

            <p className="text-3xl lg:text-4xl font-extrabold mt-1.5 tabular-nums tracking-tight">
              {ledger.netPosition >= 0 ? '+' : '-'}
              {formatBDT(Math.abs(ledger.netPosition))}
            </p>
            <p className="text-xs lg:text-sm text-teal-100 mt-0.5">
              {ledger.netPosition > 0
                ? 'সব মিলিয়ে আপনি অন্যদের থেকে বেশি পাবেন'
                : ledger.netPosition < 0
                ? 'সব মিলিয়ে আপনার দেনার পরিমাণ বেশি'
                : 'আপনার দেনা-পাওনা এখন সমান'}
            </p>
          </div>

          {/* Green / Red Summary Boxes */}
          <div className="grid grid-cols-2 gap-3 lg:gap-4 mt-4 lg:mt-6">
            <button
              onClick={() => onNavigate('dena-paona')}
              className="text-left rounded-2xl bg-white text-emerald-700 hover:bg-emerald-50 p-3 lg:p-4 shadow-sm transition"
            >
              <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
                <TrendingUp className="w-3.5 h-3.5" />
                আমি পাবো
              </div>
              <p className="text-lg lg:text-2xl font-extrabold mt-1 tabular-nums text-emerald-700">
                {formatBDT(ledger.totalReceivable)}
              </p>
            </button>

            <button
              onClick={() => onNavigate('dena-paona')}
              className="text-left rounded-2xl bg-white text-rose-600 hover:bg-rose-50 p-3 lg:p-4 shadow-sm transition"
            >
              <div className="flex items-center gap-1.5 text-rose-600 text-xs font-bold">
                <TrendingDown className="w-3.5 h-3.5" />
                আমি দেবো
              </div>
              <p className="text-lg lg:text-2xl font-extrabold mt-1 tabular-nums text-rose-600">
                {formatBDT(ledger.totalPayable)}
              </p>
            </button>
          </div>
        </div>

        {/* Gift & Responsibility Mini Stats */}
        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-3 lg:gap-4">
          <div className="bg-white rounded-2xl lg:rounded-3xl p-3.5 lg:p-5 border border-slate-100 shadow-xs flex items-center gap-3 lg:gap-4">
            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5 lg:w-6 lg:h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] lg:text-xs text-slate-500 font-medium">দায়িত্ব (আম্মু/পরিবার)</p>
              <p className="text-base lg:text-2xl font-extrabold text-slate-900 tabular-nums truncate">
                {formatBDT(stats.totalResponsibility)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl lg:rounded-3xl p-3.5 lg:p-5 border border-slate-100 shadow-xs flex items-center gap-3 lg:gap-4">
            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 lg:w-6 lg:h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] lg:text-xs text-slate-500 font-medium">গিফট দিয়েছি</p>
              <p className="text-base lg:text-2xl font-extrabold text-slate-900 tabular-nums truncate">
                {formatBDT(stats.totalGift)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Projects + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Project Cards Preview */}
        <div className="lg:col-span-5 lg:order-2">
          <div className="flex items-center justify-between mb-2.5 lg:mb-3">
            <h3 className="text-sm lg:text-base font-bold text-slate-900">কাজের কার্ড</h3>
            <button
              onClick={() => onNavigate('projects')}
              className="text-xs font-semibold text-teal-700 flex items-center gap-0.5 hover:underline"
            >
              সব দেখুন <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex lg:flex-col gap-3 overflow-x-auto lg:overflow-visible no-scrollbar pb-1 -mx-4 px-4 lg:mx-0 lg:px-0">
            {projectSummaries.map((proj) => {
              const colorCfg = PROJECT_COLORS.find((c) => c.id === proj.color) || PROJECT_COLORS[0];
              return (
                <button
                  key={proj.id}
                  onClick={() => {
                    onSelectProject(proj.id);
                    onNavigate('projects');
                  }}
                  className="shrink-0 w-56 lg:w-full text-left bg-white rounded-2xl p-3.5 lg:p-4 border border-slate-100 shadow-xs hover:border-teal-200 hover:shadow-sm transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl bg-gradient-to-br ${colorCfg.gradient} text-white flex items-center justify-center shrink-0`}
                      >
                        <ProjectIcon icon={proj.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{proj.name}</p>
                        <p className="text-[11px] text-slate-500">মোট খরচ</p>
                      </div>
                    </div>
                    <p className="hidden lg:block text-base font-extrabold text-slate-900 tabular-nums shrink-0">
                      {formatBDT(proj.totalSpent)}
                    </p>
                  </div>
                  <p className="lg:hidden text-lg font-extrabold text-slate-900 mt-3 tabular-nums">
                    {formatBDT(proj.totalSpent)}
                  </p>
                  {proj.totalOwedOnProject > 0 && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">
                      ধার বাকি: {formatBDT(proj.totalOwedOnProject)}
                    </p>
                  )}
                  {proj.budget > 0 && (
                    <div className="mt-2.5">
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${colorCfg.gradient}`}
                          style={{ width: `${proj.progress}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                        <span>{proj.progress}% খরচ</span>
                        <span>বাজেট {formatBDT(proj.budget)}</span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="lg:col-span-7 lg:order-1">
          <div className="flex items-center justify-between mb-2.5 lg:mb-3">
            <h3 className="text-sm lg:text-base font-bold text-slate-900">সাম্প্রতিক হিসাব</h3>
            <button
              onClick={() => onOpenEntry()}
              className="text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 px-2.5 py-1 rounded-full flex items-center gap-1 transition"
            >
              <Plus className="w-3.5 h-3.5" /> নতুন এন্ট্রি
            </button>
          </div>

          <div className="space-y-2.5">
            {recentTransactions.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center">
                <p className="text-sm text-slate-500">এখনো কোনো হিসাব নেই।</p>
                <button
                  onClick={() => onOpenEntry()}
                  className="mt-3 text-sm font-bold text-teal-600 hover:underline"
                >
                  + প্রথম হিসাব যোগ করুন
                </button>
              </div>
            ) : (
              recentTransactions.map((tx) => (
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
      </div>
    </div>
  );
}
