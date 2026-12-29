import React, { useState, useEffect } from 'react';
import { X, Calendar, User, ArrowUpRight, ArrowDownLeft, MessageSquare, FolderKanban } from 'lucide-react';
import { CATEGORIES, getTodayISO, generateId } from '../lib/types';

export function QuickEntryModal({
  isOpen,
  onClose,
  onSave,
  projects,
  knownPeople,
  defaults = {},
}) {
  const [date, setDate] = useState(getTodayISO());
  const [direction, setDirection] = useState('give');
  const [person, setPerson] = useState('');
  const [category, setCategory] = useState('loan');
  const [amount, setAmount] = useState('');
  const [projectId, setProjectId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDate(defaults.date || getTodayISO());
      setDirection(defaults.direction || 'give');
      setPerson(defaults.person || '');
      setCategory(defaults.category || 'loan');
      setAmount('');
      setProjectId(defaults.projectId || '');
      setNote('');
      setError('');
    }
  }, [isOpen, defaults]);

  if (!isOpen) return null;

  const suggestions = Array.from(new Set(knownPeople)).slice(0, 12);

  const handleSubmit = (e) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!person.trim()) {
      setError('কার নাম? দয়া করে নাম লিখুন।');
      return;
    }
    if (!numAmount || numAmount <= 0) {
      setError('সঠিক টাকার পরিমাণ দিন।');
      return;
    }
    onSave({
      id: generateId('tx'),
      date: date || getTodayISO(),
      person: person.trim(),
      direction,
      category,
      amount: numAmount,
      projectId,
      note: note.trim(),
      isRepayment: false,
      createdAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] md:p-4">
      <div className="w-full md:max-w-2xl bg-white rounded-t-3xl md:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in">
        {/* Sticky Header */}
        <div className="shrink-0 bg-white px-5 md:px-6 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg md:text-xl font-bold text-slate-900">নতুন হিসাব এন্ট্রি</h2>
            <p className="text-xs text-slate-500">আজকের তারিখ অটো সেট করা আছে</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="quick-entry-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 md:p-6 space-y-4">
          {/* Direction toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setDirection('give')}
              className={`flex items-center justify-center gap-1.5 py-2.5 md:py-3 rounded-xl text-sm font-semibold transition ${
                direction === 'give'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              আমি দিলাম / পাঠালাম
            </button>
            <button
              type="button"
              onClick={() => setDirection('take')}
              className={`flex items-center justify-center gap-1.5 py-2.5 md:py-3 rounded-xl text-sm font-semibold transition ${
                direction === 'take'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              আমি নিলাম / পেলাম
            </button>
          </div>

          {/* Amount & Date (side-by-side on desktop, stacked on mobile) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4">
            <div className="md:col-span-7">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                টাকার পরিমাণ (৳)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-400">
                  ৳
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setError('');
                  }}
                  autoFocus
                  className="w-full pl-11 pr-4 py-3 text-2xl font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition"
                />
              </div>
            </div>

            <div className="md:col-span-5">
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-teal-600" /> তারিখ
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-3.5 text-sm font-medium bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Person (100% width) + Wrapped Chips */}
          <div className="space-y-2.5">
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1.5">
                <User className="w-3.5 h-3.5 text-teal-600" />
                {direction === 'give' ? 'কাকে দিচ্ছেন?' : 'কার থেকে নিচ্ছেন?'}
              </label>
              <input
                type="text"
                placeholder="নাম"
                value={person}
                onChange={(e) => {
                  setPerson(e.target.value);
                  setError('');
                }}
                className="w-full px-4 py-2.5 md:py-3 text-sm font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              />
            </div>

            {suggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {suggestions.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setPerson(name)}
                    className={`text-xs px-3 py-1.5 rounded-full border font-medium transition ${
                      person === name
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Category Select Buttons */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              লেনদেনের ধরন
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`py-2.5 px-2 rounded-xl border text-center transition ${
                      active ? cat.activeColor : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className="block text-sm font-bold leading-tight">{cat.label}</span>
                    <span
                      className={`block text-[10px] mt-0.5 ${
                        active ? 'text-white/85' : 'text-slate-400'
                      }`}
                    >
                      {cat.subLabel}
                    </span>
                  </button>
                );
              })}
            </div>
            {category === 'loan' && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-1.5 mt-2">
                {direction === 'give'
                  ? 'এটি দেনা-পাওনায় "আমি পাবো" হিসেবে যোগ হবে।'
                  : 'এটি দেনা-পাওনায় "আমি দেবো" হিসেবে যোগ হবে।'}
              </p>
            )}
          </div>

          {/* Project & Note (side-by-side on desktop, stacked on mobile) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1.5">
                <FolderKanban className="w-3.5 h-3.5 text-teal-600" />
                কোন কাজের কার্ডে যোগ হবে? (ঐচ্ছিক)
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              >
                <option value="">— কোনো কার্ড নেই (সাধারণ হিসাব) —</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                মন্তব্য / নোট ({direction === 'give' ? 'কেন দিচ্ছেন?' : 'কেন পাচ্ছেন?'})
              </label>
              <input
                type="text"
                placeholder="নোট লিখুন..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 px-3 py-2 rounded-xl">
              {error}
            </p>
          )}
        </form>

        {/* Sticky Save Footer (always visible without scrolling!) */}
        <div className="shrink-0 px-5 md:px-6 py-3.5 border-t border-slate-100 bg-white safe-bottom">
          <button
            type="submit"
            form="quick-entry-form"
            className="w-full py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-700 active:scale-[0.99] text-white font-bold text-base shadow-lg shadow-teal-600/20 transition"
          >
            হিসাব সেভ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
