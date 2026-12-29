import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, Calendar, MessageSquare } from 'lucide-react';
import { formatBDT, getTodayISO, generateId } from '../lib/types';

export function RepaymentModal({ personLedger, projects, onClose, onSave }) {
  const [mode, setMode] = useState('partial'); // 'full' | 'partial'
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [projectId, setProjectId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (personLedger) {
      const remaining = Math.abs(personLedger.net);
      const lastProjectTx = (personLedger.transactions || []).find(
        (t) => t.category === 'loan' && !t.isRepayment && t.projectId
      );
      setMode('full');
      setAmount(String(remaining));
      setDate(getTodayISO());
      setProjectId(lastProjectTx?.projectId || '');
      setNote('');
      setError('');
    }
  }, [personLedger]);

  if (!personLedger) return null;

  const remaining = Math.abs(personLedger.net);
  // If net > 0: they owe me => repayment means I TAKE money back ('take')
  // If net < 0: I owe them => repayment means I GIVE money back ('give')
  const theyOweMe = personLedger.net > 0;
  const repayDirection = theyOweMe ? 'take' : 'give';

  const handleMode = (nextMode) => {
    setMode(nextMode);
    if (nextMode === 'full') setAmount(String(remaining));
    else setAmount('');
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) {
      setError('সঠিক কিস্তি বা পরিশোধের পরিমাণ দিন।');
      return;
    }
    const defaultNote =
      num >= remaining
        ? theyOweMe
          ? 'সম্পূর্ণ ধার ফেরত পেয়েছি'
          : 'সম্পূর্ণ ধার পরিশোধ করেছি'
        : theyOweMe
        ? 'কিস্তিতে ধার ফেরত পেয়েছি'
        : 'কিস্তিতে ধার পরিশোধ করেছি';

    onSave({
      id: generateId('rep'),
      date: date || getTodayISO(),
      person: personLedger.person,
      direction: repayDirection,
      category: 'loan',
      amount: num,
      projectId,
      note: note.trim() || defaultNote,
      isRepayment: true,
      createdAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div
          className={`px-5 py-4 text-white flex items-center justify-between ${
            theyOweMe ? 'bg-emerald-600' : 'bg-rose-600'
          }`}
        >
          <div>
            <p className="text-xs text-white/85 font-medium">
              {theyOweMe ? 'ধার ফেরত পাচ্ছেন (কিস্তি/সম্পূর্ণ)' : 'ধার পরিশোধ করছেন (কিস্তি/সম্পূর্ণ)'}
            </p>
            <h2 className="text-lg font-bold">{personLedger.person}</h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
            <span className="text-sm text-slate-600 font-medium">
              {theyOweMe ? 'মোট পাওনা বাকি' : 'মোট দেনা বাকি'}
            </span>
            <span
              className={`text-xl font-bold tabular-nums ${
                theyOweMe ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {formatBDT(remaining)}
            </span>
          </div>

          {/* Mode switch */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleMode('partial')}
              className={`py-2.5 rounded-xl text-sm font-semibold border transition ${
                mode === 'partial'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              কিস্তিতে (আংশিক)
            </button>
            <button
              type="button"
              onClick={() => handleMode('full')}
              className={`py-2.5 rounded-xl text-sm font-semibold border transition flex items-center justify-center gap-1 ${
                mode === 'full'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              সম্পূর্ণ পরিশোধ
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              পরিশোধের পরিমাণ (৳)
            </label>
            <input
              type="number"
              inputMode="decimal"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError('');
              }}
              placeholder="যেমন: 2000"
              className="w-full px-4 py-3 text-xl font-bold bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
            />
          </div>

          {/* Quick half / quarter presets */}
          <div className="flex gap-2">
            {[0.25, 0.5, 1].map((ratio) => {
              const preset = Math.round(remaining * ratio);
              return (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => {
                    setAmount(String(preset));
                    setMode(ratio === 1 ? 'full' : 'partial');
                  }}
                  className="flex-1 text-xs py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition"
                >
                  {ratio === 1 ? 'সব' : `${ratio * 100}%`} ({formatBDT(preset)})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-teal-600" /> তারিখ
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                কাজের কার্ড (ঐচ্ছিক)
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">সাধারণ</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-teal-600" /> নোট (ঐচ্ছিক)
            </label>
            <input
              type="text"
              placeholder="যেমন: বিকাশে পাঠানো / ২য় কিস্তি"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            className={`w-full py-3.5 rounded-2xl text-white font-bold text-base shadow-lg transition ${
              theyOweMe
                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
            }`}
          >
            {theyOweMe ? 'ফেরত পাওয়া হিসেবে সেভ করুন' : 'পরিশোধ হিসেবে সেভ করুন'}
          </button>
        </form>
      </div>
    </div>
  );
}
