import React, { useState, useRef } from 'react';
import {
  Cloud,
  CloudUpload,
  CloudDownload,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Smartphone,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  DEFAULT_SHEETS_URL,
  exportTransactionsToCSV,
  exportFullBackupJSON,
} from '../lib/storage';

export function SettingsView({
  sheetsUrl,
  syncPin = '',
  lastSync,
  autoSync,
  syncStatus,
  syncMessage,
  transactions,
  projects,
  onSaveSheetsSettings,
  onPushToSheets,
  onPullFromSheets,
  onImportJSON,
  onResetSampleData,
  onClearAllData,
}) {
  const [urlInput, setUrlInput] = useState(sheetsUrl || DEFAULT_SHEETS_URL);
  const [pinInput, setPinInput] = useState(syncPin || '');
  const [showPin, setShowPin] = useState(false);
  const fileRef = useRef(null);

  const handleSaveUrl = () => {
    const finalUrl = urlInput.trim() || DEFAULT_SHEETS_URL;
    setUrlInput(finalUrl);
    onSaveSheetsSettings({ sheetsUrl: finalUrl, syncPin: pinInput.trim() });
  };

  const handleFileImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.transactions)) {
          onImportJSON(parsed);
        } else {
          alert('সঠিক ব্যাকআপ JSON ফাইল নয়।');
        }
      } catch {
        alert('ফাইল পড়তে সমস্যা হয়েছে।');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 lg:items-start pb-4">
      {/* Google Sheets Sync Card */}
      <div className="lg:col-span-7 bg-white rounded-3xl p-5 lg:p-6 border border-slate-100 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Cloud className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Google Sheets সিঙ্ক</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ফোন হারালেও বা অ্যাপ ডিলিট হলেও আপনার Google Sheet-এ সব হিসাব সুরক্ষিত থাকবে।
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Google Apps Script Web App URL
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              placeholder={DEFAULT_SHEETS_URL}
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="flex-1 min-w-0 px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              onClick={handleSaveUrl}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0 hover:bg-slate-800"
            >
              সেভ
            </button>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            ফাঁকা রেখে সেভ করলে ডিফল্ট Google Sheet URL অটো বসে যাবে।
          </p>
        </div>

        <div>
          <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1.5">
            <Lock className="w-3.5 h-3.5 text-teal-600" />
            Sync PIN (নিরাপত্তা পিন — ঐচ্ছিক)
          </label>
          <div className="relative">
            <input
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              placeholder="Google Apps Script-এ সেট করা পিন"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full pl-3.5 pr-10 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="button"
              onClick={() => setShowPin((v) => !v)}
              title={showPin ? 'পিন লুকান' : 'পিন দেখুন'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Apps Script-এর <b>Script Properties → SYNC_PIN</b>-এ যে পিন দেবেন, এখানেও ঠিক সেটিই দিয়ে <b>সেভ</b> করুন।
          </p>
        </div>

        <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-slate-800">অটো সিঙ্ক</p>
            <p className="text-[11px] text-slate-500">নতুন হিসাব যোগ করলেই অটো Google Sheet-এ সেভ হবে</p>
          </div>
          <input
            type="checkbox"
            checked={autoSync}
            onChange={(e) => onSaveSheetsSettings({ autoSync: e.target.checked })}
            className="w-5 h-5 accent-teal-600"
          />
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => onPushToSheets(urlInput.trim() || sheetsUrl, pinInput.trim())}
            disabled={syncStatus === 'syncing'}
            className="py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            {syncStatus === 'syncing' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CloudUpload className="w-4 h-4" />
            )}
            Sheet-এ পাঠান
          </button>
          <button
            onClick={() => onPullFromSheets(urlInput.trim() || sheetsUrl, pinInput.trim())}
            disabled={syncStatus === 'syncing'}
            className="py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            {syncStatus === 'syncing' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CloudDownload className="w-4 h-4" />
            )}
            Sheet থেকে আনুন
          </button>
        </div>

        {syncMessage && (
          <div
            className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
              syncStatus === 'error'
                ? 'bg-rose-50 text-rose-700 border border-rose-100'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
            }`}
          >
            {syncStatus === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{syncMessage}</span>
          </div>
        )}

        {lastSync && (
          <p className="text-[11px] text-slate-400">
            সর্বশেষ সিঙ্ক: {new Date(lastSync).toLocaleString('en-GB')}
          </p>
        )}

        {/* Quick Setup Guide */}
        <details className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
          <summary className="text-xs font-bold text-slate-700 cursor-pointer">
            কিভাবে Google Sheet কানেক্ট করবেন? (সহজ ৫ ধাপ)
          </summary>
          <ol className="text-xs text-slate-600 space-y-1.5 mt-2.5 list-decimal list-inside leading-relaxed">
            <li>Google Sheets-এ নতুন একটি ফাইল খুলুন (নাম দিন: <b>Amar Hisab DB</b>)।</li>
            <li>মেনু থেকে <b>Extensions → Apps Script</b> ওপেন করুন।</li>
            <li>প্রজেক্টের <code>google-sheets/Code.gs</code> ফাইলটি কপি করে পেস্ট করুন।</li>
            <li><b>Deploy → New deployment → Web app</b> সিলেক্ট করে Access দিন <b>Anyone</b>।</li>
            <li>পাওয়া <code>/exec</code> URL-টি উপরের বক্সে পেস্ট করে <b>সেভ</b> করুন।</li>
          </ol>
        </details>
      </div>

      {/* Right Column on Desktop */}
      <div className="lg:col-span-5 space-y-4">
      {/* PWA Install Tip */}
      <div className="bg-teal-50 rounded-2xl p-4 border border-teal-100 flex items-start gap-3">
        <Smartphone className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
        <div className="text-xs text-teal-900 leading-relaxed">
          <p className="font-bold">মোবাইলে অ্যাপ হিসেবে ইনস্টল করুন</p>
          <p className="mt-0.5 text-teal-800">
            Android Chrome-এ মেনু (⋮) → <b>Add to Home screen</b> দিন। iPhone Safari-তে Share →{' '}
            <b>Add to Home Screen</b> দিন।
          </p>
        </div>
      </div>

      {/* Offline Backup & Export */}
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900">ব্যাকআপ ও এক্সপোর্ট</h3>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => exportTransactionsToCSV(transactions, projects)}
            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Download className="w-4 h-4" /> Excel / CSV
          </button>
          <button
            onClick={() => exportFullBackupJSON(transactions, projects)}
            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Download className="w-4 h-4" /> JSON ব্যাকআপ
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileImport}
          className="hidden"
        />
        <button
          onClick={() => fileRef.current?.click()}
          className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition"
        >
          <Upload className="w-4 h-4" /> আগের JSON ব্যাকআপ রিস্টোর করুন
        </button>
      </div>

      {/* Reset / Clear */}
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900">ডেটা ম্যানেজমেন্ট</h3>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => {
              if (confirm('ডেমো ডেটা লোড করবেন? বর্তমান ডেটা রিপ্লেস হবে।')) {
                onResetSampleData();
              }
            }}
            className="py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold flex items-center justify-center gap-1.5 border border-amber-200 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" /> ডেমো ডেটা
          </button>
          <button
            onClick={() => {
              if (confirm('সব হিসাব মুছে একদম নতুনভাবে শুরু করবেন?')) {
                onClearAllData();
              }
            }}
            className="py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5 border border-rose-200 transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> সব মুছুন
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
