import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Home,
  Scale,
  FolderKanban,
  ListOrdered,
  Settings,
  Plus,
  RefreshCw,
  WifiOff,
  CloudUpload,
  AlertCircle,
} from 'lucide-react';
import {
  DEFAULT_PROJECTS,
  DEFAULT_TRANSACTIONS,
} from './lib/types';
import {
  DEFAULT_SHEETS_URL,
  loadLocalState,
  saveTransactions,
  saveProjects,
  saveSyncSettings,
  pushToGoogleSheets,
  pullFromGoogleSheets,
} from './lib/storage';
import {
  computePersonLedgers,
  computeProjectSummaries,
  computeOverallStats,
} from './lib/calculations';
import { DashboardView } from './components/DashboardView';
import { DenaPaonaView } from './components/DenaPaonaView';
import { ProjectsView } from './components/ProjectsView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { QuickEntryModal } from './components/QuickEntryModal';
import { RepaymentModal } from './components/RepaymentModal';

const NAV_ITEMS = [
  { id: 'home', label: 'হোম', icon: Home },
  { id: 'dena-paona', label: 'দেনা-পাওনা', icon: Scale },
  { id: 'projects', label: 'কার্ডসমূহ', icon: FolderKanban },
  { id: 'history', label: 'ইতিহাস', icon: ListOrdered },
  { id: 'settings', label: 'সেটিংস', icon: Settings },
];

export default function App() {
  const initial = useMemo(() => loadLocalState(), []);
  const [transactions, setTransactions] = useState(initial.transactions);
  const [projects, setProjects] = useState(initial.projects);
  const [sheetsUrl, setSheetsUrl] = useState(initial.sheetsUrl);
  const [syncPin, setSyncPin] = useState(initial.syncPin);
  const [lastSync, setLastSync] = useState(initial.lastSync);
  const [autoSync, setAutoSync] = useState(initial.autoSync);
  const [pendingSync, setPendingSync] = useState(initial.pendingSync);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [tab, setTab] = useState('home');
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [entryModal, setEntryModal] = useState({ open: false, defaults: {} });
  const [repayTarget, setRepayTarget] = useState(null);

  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'ok' | 'error'
  const [syncMessage, setSyncMessage] = useState('');
  const [sheetConnected, setSheetConnected] = useState(false);
  const [toast, setToast] = useState('');
  const syncingRef = useRef(false);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  const markPendingSync = useCallback((flag) => {
    setPendingSync(flag);
    saveSyncSettings({ pendingSync: flag });
  }, []);

  const runPushSync = useCallback(
    async (
      urlOverride,
      nextTx = transactions,
      nextProj = projects,
      silent = false,
      reason = '',
      pinOverride
    ) => {
      const targetUrl = (urlOverride !== undefined ? urlOverride : sheetsUrl).trim();
      const targetPin = (pinOverride !== undefined ? pinOverride : syncPin).trim();
      if (!targetUrl) {
        if (!silent) {
          setSyncStatus('error');
          setSyncMessage('আগে Google Sheets-এর Web App URL সেভ করুন।');
        }
        return false;
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        markPendingSync(true);
        setSyncStatus('error');
        setSyncMessage('ইন্টারনেট নেই — অ্যাপে সেভ আছে, ইন্টারনেট পেলেই আপডেট হবে।');
        if (!silent) showToast('অফলাইনে সেভ হয়েছে • ইন্টারনেট পেলেই সিঙ্ক হবে');
        return false;
      }

      if (syncingRef.current) {
        markPendingSync(true);
        return false;
      }
      syncingRef.current = true;
      setSyncStatus('syncing');
      if (!silent) setSyncMessage('Google Sheet-এ সিঙ্ক হচ্ছে...');
      try {
        const res = await pushToGoogleSheets(targetUrl, nextTx, nextProj, targetPin);
        const ts = res.syncedAt || new Date().toISOString();
        setLastSync(ts);
        markPendingSync(false);
        saveSyncSettings({ lastSync: ts, pendingSync: false });
        setSyncStatus('ok');
        setSheetConnected(true);
        setSyncMessage('সফলভাবে Google Sheet-এ সেভ হয়েছে!');
        if (reason === 'reconnect') {
          showToast('ইন্টারনেট এসেছে — Google Sheet আপডেট হয়েছে!');
        } else if (!silent) {
          showToast('Google Sheet সিঙ্ক সম্পন্ন');
        }
        return true;
      } catch (err) {
        markPendingSync(true);
        setSyncStatus('error');
        setSheetConnected(false);
        setSyncMessage(
          (err.message || 'সিঙ্ক ব্যর্থ হয়েছে।') + ' (অপেক্ষমাণ আছে — পরে অটো চেষ্টা হবে)'
        );
        return false;
      } finally {
        syncingRef.current = false;
      }
    },
    [sheetsUrl, syncPin, transactions, projects, showToast, markPendingSync]
  );

  // Automatic offline -> online sync listener
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (pendingSync && sheetsUrl && autoSync) {
        runPushSync(sheetsUrl, transactions, projects, true, 'reconnect');
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    const handleVisible = () => {
      if (
        document.visibilityState === 'visible' &&
        navigator.onLine &&
        pendingSync &&
        sheetsUrl &&
        autoSync
      ) {
        runPushSync(sheetsUrl, transactions, projects, true, 'reconnect');
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisible);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisible);
    };
  }, [pendingSync, sheetsUrl, autoSync, transactions, projects, runPushSync]);

  const runPullSync = useCallback(
    async (urlOverride, silent = false, pinOverride) => {
      const targetUrl = (urlOverride !== undefined ? urlOverride : sheetsUrl).trim();
      const targetPin = (pinOverride !== undefined ? pinOverride : syncPin).trim();
      if (!targetUrl) {
        if (!silent) {
          setSyncStatus('error');
          setSyncMessage('আগে Google Sheets-এর Web App URL সেভ করুন।');
        }
        return false;
      }
      if (syncingRef.current) return false;
      syncingRef.current = true;
      setSyncStatus('syncing');
      if (!silent) setSyncMessage('Google Sheet থেকে ডেটা আনা হচ্ছে...');
      try {
        const res = await pullFromGoogleSheets(targetUrl, targetPin);
        if (Array.isArray(res.transactions)) {
          setTransactions(res.transactions);
        }
        if (Array.isArray(res.projects) && res.projects.length > 0) {
          setProjects(res.projects);
        }
        const ts = res.syncedAt || new Date().toISOString();
        setLastSync(ts);
        saveSyncSettings({ lastSync: ts });
        setSyncStatus('ok');
        setSheetConnected(true);
        setSyncMessage('Google Sheet থেকে সর্বশেষ হিসাব লোড হয়েছে!');
        if (!silent) showToast('Google Sheet সিঙ্ক সম্পন্ন');
        return true;
      } catch (err) {
        setSyncStatus('error');
        setSheetConnected(false);
        setSyncMessage(err.message || 'ডেটা আনতে সমস্যা হয়েছে।');
        if (!silent) showToast('সিঙ্ক ব্যর্থ হয়েছে — আবার চেষ্টা করুন');
        return false;
      } finally {
        syncingRef.current = false;
      }
    },
    [sheetsUrl, syncPin, showToast]
  );

  // Smart sync: push if local unsynced changes exist, otherwise pull latest from Sheet
  const runSmartSync = useCallback(
    async (silent = false) => {
      if (!sheetsUrl.trim()) {
        if (!silent) {
          setTab('settings');
          showToast('আগে Google Sheet-এর URL সেভ করুন');
        }
        return false;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (!silent) showToast('ইন্টারনেট নেই — অফলাইনে সেভ আছে');
        return false;
      }
      if (pendingSync) {
        return runPushSync(sheetsUrl, transactions, projects, silent);
      }
      return runPullSync(sheetsUrl, silent);
    },
    [sheetsUrl, pendingSync, transactions, projects, runPushSync, runPullSync, showToast]
  );

  // Auto-sync on app open and when switching back to the app/tab
  const didAutoSyncRef = useRef(false);
  useEffect(() => {
    if (didAutoSyncRef.current) return;
    didAutoSyncRef.current = true;
    if (sheetsUrl && autoSync && typeof navigator !== 'undefined' && navigator.onLine) {
      runSmartSync(true);
    }
  }, [sheetsUrl, autoSync, runSmartSync]);

  useEffect(() => {
    const onFocusSync = () => {
      if (
        document.visibilityState === 'visible' &&
        sheetsUrl &&
        autoSync &&
        navigator.onLine
      ) {
        runSmartSync(true);
      }
    };
    document.addEventListener('visibilitychange', onFocusSync);
    return () => document.removeEventListener('visibilitychange', onFocusSync);
  }, [sheetsUrl, autoSync, runSmartSync]);

  const handleSaveSheetsSettings = (patch) => {
    const nextUrl =
      patch.sheetsUrl !== undefined
        ? String(patch.sheetsUrl || '').trim() || DEFAULT_SHEETS_URL
        : sheetsUrl;
    const nextPin = patch.syncPin !== undefined ? String(patch.syncPin || '').trim() : syncPin;
    if (patch.sheetsUrl !== undefined) setSheetsUrl(nextUrl);
    if (patch.syncPin !== undefined) setSyncPin(nextPin);
    if (patch.autoSync !== undefined) setAutoSync(patch.autoSync);
    saveSyncSettings({ ...patch, ...(patch.sheetsUrl !== undefined ? { sheetsUrl: nextUrl } : {}) });
    showToast('সেটিংস সেভ হয়েছে');
    if (patch.sheetsUrl !== undefined || patch.syncPin !== undefined) {
      if (isOnline) runPullSync(nextUrl, false, nextPin);
    }
  };

  const handleAddTransaction = (tx) => {
    const nextTx = [tx, ...transactions];
    setTransactions(nextTx);
    if (!isOnline) {
      markPendingSync(true);
      showToast('অফলাইনে সেভ হয়েছে • ইন্টারনেট পেলেই আপডেট হবে');
      return;
    }
    showToast(tx.isRepayment ? 'পরিশোধ সেভ হয়েছে' : 'নতুন হিসাব সেভ হয়েছে');
    if (autoSync && sheetsUrl) {
      runPushSync(sheetsUrl, nextTx, projects, true);
    } else if (sheetsUrl) {
      markPendingSync(true);
    }
  };

  const handleDeleteTransaction = (id) => {
    if (!confirm('এই হিসাবটি মুছে ফেলবেন?')) return;
    const nextTx = transactions.filter((t) => t.id !== id);
    setTransactions(nextTx);
    if (!isOnline) {
      markPendingSync(true);
      showToast('অফলাইনে মুছে ফেলা হয়েছে • নেট এলে আপডেট হবে');
      return;
    }
    showToast('হিসাব মুছে ফেলা হয়েছে');
    if (autoSync && sheetsUrl) {
      runPushSync(sheetsUrl, nextTx, projects, true);
    } else if (sheetsUrl) {
      markPendingSync(true);
    }
  };

  const handleAddProject = (proj) => {
    const nextProj = [proj, ...projects];
    setProjects(nextProj);
    if (!isOnline) {
      markPendingSync(true);
      showToast(`"${proj.name}" অফলাইনে তৈরি হয়েছে`);
      return;
    }
    showToast(`"${proj.name}" কার্ড তৈরি হয়েছে`);
    if (autoSync && sheetsUrl) {
      runPushSync(sheetsUrl, transactions, nextProj, true);
    } else if (sheetsUrl) {
      markPendingSync(true);
    }
  };

  const handleUpdateProject = (updatedProj) => {
    const nextProj = projects.map((p) => (p.id === updatedProj.id ? { ...p, ...updatedProj } : p));
    setProjects(nextProj);
    if (!isOnline) {
      markPendingSync(true);
      showToast(`"${updatedProj.name}" অফলাইনে আপডেট হয়েছে`);
      return;
    }
    showToast(`"${updatedProj.name}" কার্ড আপডেট হয়েছে`);
    if (autoSync && sheetsUrl) {
      runPushSync(sheetsUrl, transactions, nextProj, true);
    } else if (sheetsUrl) {
      markPendingSync(true);
    }
  };

  const handleDeleteProject = (id) => {
    const nextProj = projects.filter((p) => p.id !== id);
    setProjects(nextProj);
    if (!isOnline) {
      markPendingSync(true);
      showToast('অফলাইনে কার্ড মুছে ফেলা হয়েছে');
      return;
    }
    showToast('কার্ড মুছে ফেলা হয়েছে');
    if (autoSync && sheetsUrl) {
      runPushSync(sheetsUrl, transactions, nextProj, true);
    } else if (sheetsUrl) {
      markPendingSync(true);
    }
  };

  const handleImportJSON = (parsed) => {
    const nextTx = Array.isArray(parsed.transactions) ? parsed.transactions : transactions;
    const nextProj =
      Array.isArray(parsed.projects) && parsed.projects.length > 0 ? parsed.projects : projects;
    setTransactions(nextTx);
    setProjects(nextProj);
    if (!isOnline) {
      markPendingSync(true);
      showToast('অফলাইনে রিস্টোর হয়েছে • নেট এলে আপডেট হবে');
      return;
    }
    showToast('ব্যাকআপ রিস্টোর হয়েছে');
    if (autoSync && sheetsUrl) {
      runPushSync(sheetsUrl, nextTx, nextProj, true);
    } else if (sheetsUrl) {
      markPendingSync(true);
    }
  };

  // Only display real data once connected to Google Sheet; otherwise show all zeros
  const isSheetActive = sheetConnected && isOnline && syncStatus !== 'error' && Boolean(sheetsUrl.trim());
  const visibleTransactions = isSheetActive ? transactions : [];
  const visibleProjects = isSheetActive ? projects : [];

  const ledger = useMemo(() => computePersonLedgers(visibleTransactions), [visibleTransactions]);
  const projectSummaries = useMemo(
    () => computeProjectSummaries(visibleProjects, visibleTransactions),
    [visibleProjects, visibleTransactions]
  );
  const stats = useMemo(() => computeOverallStats(visibleTransactions), [visibleTransactions]);
  const projectMap = useMemo(
    () => Object.fromEntries(visibleProjects.map((p) => [p.id, p.name])),
    [visibleProjects]
  );
  const knownPeople = useMemo(() => ledger.people.map((p) => p.person), [ledger.people]);
  const recentTransactions = useMemo(
    () =>
      [...visibleTransactions]
        .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))
        .slice(0, 6),
    [visibleTransactions]
  );

  const openEntry = (defaults = {}) => setEntryModal({ open: true, defaults });
  const activeNav = NAV_ITEMS.find((item) => item.id === tab) || NAV_ITEMS[0];

  const pageMeta = {
    home: { title: 'ড্যাশবোর্ড', subtitle: 'আপনার দেনা-পাওনা ও কাজের সারসংক্ষেপ' },
    'dena-paona': { title: 'দেনা-পাওনা', subtitle: 'ব্যক্তিভিত্তিক ধার, পাওনা ও পরিশোধের হিসাব' },
    projects: { title: 'কাজের কার্ড', subtitle: 'বাড়ি, বাইক বা যেকোনো কাজের আলাদা বাজেট ও খরচ' },
    history: { title: 'ইতিহাস', subtitle: 'সব লেনদেন খুঁজুন ও ফিল্টার করুন' },
    settings: { title: 'সেটিংস', subtitle: 'Google Sheets সিঙ্ক ও ব্যাকআপ ম্যানেজমেন্ট' },
  };
  const currentMeta = pageMeta[tab] || pageMeta.home;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 bg-white border-r border-slate-200 z-40">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt="Amar Hisab"
              className="w-10 h-10 rounded-xl shadow-xs shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold text-slate-900 leading-tight truncate">
                আমার হিসাব
              </h1>
              <p className="text-[11px] text-slate-500 font-medium leading-snug truncate">
                ডিজিটাল খাতা
              </p>
            </div>
          </div>

          <button
            onClick={() => openEntry()}
            className="mt-4 w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-[0.99] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> নতুন এন্ট্রি
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  if (item.id !== 'projects') setSelectedProjectId(null);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition ${
                  active
                    ? 'bg-teal-50 text-teal-800 font-bold shadow-2xs'
                    : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-600">
                {!isOnline
                  ? 'অফলাইন মোড'
                  : sheetsUrl
                  ? pendingSync
                    ? 'সিঙ্ক বাকি আছে'
                    : 'Google Sheet সংযুক্ত'
                  : 'লোকাল মোড'}
              </span>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  !isOnline || pendingSync
                    ? 'bg-amber-500'
                    : sheetsUrl
                    ? 'bg-emerald-500'
                    : 'bg-slate-400'
                }`}
              />
            </div>
            {sheetsUrl && isOnline && (
              <button
                onClick={() => runSmartSync(false)}
                disabled={syncStatus === 'syncing'}
                className="w-full py-1.5 rounded-lg bg-white hover:bg-teal-50 border border-slate-200 text-teal-700 text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                />
                {syncStatus === 'syncing'
                  ? 'সিঙ্ক হচ্ছে...'
                  : pendingSync
                  ? 'এখনই সিঙ্ক করুন'
                  : 'Sheet সিঙ্ক করুন'}
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top App Bar (Mobile + Desktop) */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-100">
          <div className="max-w-lg lg:max-w-6xl mx-auto px-4 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-4">
            {/* Mobile Brand */}
            <div className="flex items-center gap-2.5 lg:hidden">
              <img
                src={`${import.meta.env.BASE_URL}icon.svg`}
                alt="Amar Hisab"
                className="w-8 h-8 rounded-xl shadow-xs"
              />
              <div>
                <h1 className="text-base font-extrabold text-slate-900 leading-tight">আমার হিসাব</h1>
                <p className="text-[10px] text-slate-500 font-medium leading-none">
                  দেনা-পাওনা ও কাজের ডিজিটাল খাতা
                </p>
              </div>
            </div>

            {/* Desktop Page Heading */}
            <div className="hidden lg:block min-w-0">
              <h2 className="text-xl font-extrabold text-slate-900 leading-tight truncate">
                {currentMeta.title}
              </h2>
              <p className="text-xs text-slate-500 font-medium truncate">
                {currentMeta.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!isOnline && (
                <span
                  title="ইন্টারনেট নেই — ডেটা অ্যাপে সেভ হচ্ছে"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold"
                >
                  <WifiOff className="w-3.5 h-3.5" /> অফলাইন
                </span>
              )}
              {isOnline && pendingSync && sheetsUrl && (
                <button
                  onClick={() => runPushSync()}
                  title="অপেক্ষমাণ ডেটা Sheet-এ পাঠান"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold hover:bg-amber-100"
                >
                  <CloudUpload className="w-3.5 h-3.5" /> সিঙ্ক বাকি
                </button>
              )}
              {sheetsUrl && isOnline && !pendingSync && (
                <button
                  onClick={() => runSmartSync(false)}
                  disabled={syncStatus === 'syncing'}
                  title="Google Sheet সিঙ্ক করুন"
                  className="p-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 transition"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  />
                </button>
              )}
              <button
                onClick={() => openEntry()}
                className="px-3 lg:px-4 py-1.5 lg:py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs lg:text-sm font-bold flex items-center gap-1.5 shadow-xs transition"
              >
                <Plus className="w-4 h-4" />
                <span className="lg:hidden">এন্ট্রি</span>
                <span className="hidden lg:inline">নতুন এন্ট্রি</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-lg lg:max-w-6xl mx-auto px-4 lg:px-8 pt-4 lg:pt-6 pb-24 lg:pb-10">
        {/* Global Google Sheet Connection Error Banner (Mobile & Desktop) */}
        {(!sheetsUrl.trim() || !isOnline || syncStatus === 'error') && tab !== 'settings' && (
          <div
            className={`mb-4 rounded-2xl p-3.5 lg:p-4 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs ${
              !isOnline
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {!isOnline ? (
                <WifiOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-xs lg:text-sm font-bold leading-snug">
                  {!isOnline
                    ? 'ইন্টারনেট নেই — Google Sheet কানেক্ট হচ্ছে না!'
                    : !sheetsUrl.trim()
                    ? 'Google Sheet কানেক্ট করা নেই!'
                    : 'Google Sheet কানেক্ট হচ্ছে না!'}
                </p>
                <p className="text-[11px] lg:text-xs opacity-85 mt-0.5 leading-relaxed">
                  {!isOnline
                    ? 'অনলাইনে এলেই Google Sheet থেকে সর্বশেষ ডেটা লোড হবে।'
                    : !sheetsUrl.trim()
                    ? 'সব ডেটা Google Sheet থেকে দেখাতে সেটিংসে গিয়ে Web App URL ও পিন সেভ করুন।'
                    : syncMessage || 'URL বা Sync PIN ভুল হতে পারে। আবার চেষ্টা করুন।'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {sheetsUrl.trim() && isOnline && (
                <button
                  onClick={() => runSmartSync(false)}
                  disabled={syncStatus === 'syncing'}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  আবার চেষ্টা করুন
                </button>
              )}
              <button
                onClick={() => setTab('settings')}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold transition"
              >
                সেটিংস
              </button>
            </div>
          </div>
        )}
        {tab === 'home' && (
          <DashboardView
            ledger={ledger}
            stats={stats}
            projectSummaries={projectSummaries}
            recentTransactions={recentTransactions}
            projectMap={projectMap}
            sheetsUrl={sheetsUrl}
            isOnline={isOnline}
            pendingSync={pendingSync}
            syncStatus={syncStatus}
            lastSync={lastSync}
            onSyncNow={() => runSmartSync(false)}
            onOpenEntry={openEntry}
            onNavigate={setTab}
            onSelectProject={setSelectedProjectId}
            onDeleteTx={handleDeleteTransaction}
          />
        )}

        {tab === 'dena-paona' && (
          <DenaPaonaView
            ledger={ledger}
            projectMap={projectMap}
            onRepay={(p) => setRepayTarget(p)}
            onQuickEntryForPerson={(person) => openEntry({ person, category: 'loan' })}
            onDeleteTx={handleDeleteTransaction}
          />
        )}

        {tab === 'projects' && (
          <ProjectsView
            projectSummaries={projectSummaries}
            selectedProjectId={selectedProjectId}
            onSelectProject={setSelectedProjectId}
            onAddProject={handleAddProject}
            onUpdateProject={handleUpdateProject}
            onDeleteProject={handleDeleteProject}
            onAddEntryForProject={(projectId) =>
              openEntry({ projectId, category: 'responsibility' })
            }
            onDeleteTx={handleDeleteTransaction}
          />
        )}

        {tab === 'history' && (
          <HistoryView
            transactions={visibleTransactions}
            projectMap={projectMap}
            onDeleteTx={handleDeleteTransaction}
          />
        )}

        {tab === 'settings' && (
          <SettingsView
            sheetsUrl={sheetsUrl}
            syncPin={syncPin}
            lastSync={lastSync}
            autoSync={autoSync}
            syncStatus={syncStatus}
            syncMessage={syncMessage}
            transactions={transactions}
            projects={projects}
            onSaveSheetsSettings={handleSaveSheetsSettings}
            onPushToSheets={(url, pin) => runPushSync(url, transactions, projects, false, '', pin)}
            onPullFromSheets={(url, pin) => runPullSync(url, false, pin)}
            onImportJSON={handleImportJSON}
            onResetSampleData={() => {
              setTransactions(DEFAULT_TRANSACTIONS);
              setProjects(DEFAULT_PROJECTS);
              showToast('ডেমো ডেটা লোড হয়েছে');
              if (autoSync && sheetsUrl && isOnline) {
                runPushSync(sheetsUrl, DEFAULT_TRANSACTIONS, DEFAULT_PROJECTS, true);
              } else if (sheetsUrl) {
                markPendingSync(true);
              }
            }}
            onClearAllData={() => {
              setTransactions([]);
              showToast('সব লেনদেন মুছে ফেলা হয়েছে');
              if (autoSync && sheetsUrl && isOnline) {
                runPushSync(sheetsUrl, [], projects, true);
              } else if (sheetsUrl) {
                markPendingSync(true);
              }
            }}
          />
        )}
        </main>
      </div>

      {/* Floating Add Button (Mobile Thumb Friendly) */}
      {tab !== 'settings' && (
        <button
          onClick={() => openEntry()}
          aria-label="নতুন হিসাব যোগ করুন"
          className="lg:hidden fixed bottom-[88px] right-4 sm:right-[calc(50%-224px)] z-30 w-14 h-14 rounded-full bg-teal-600 hover:bg-teal-700 active:scale-95 text-white shadow-xl shadow-teal-600/30 flex items-center justify-center transition"
        >
          <Plus className="w-7 h-7" />
        </button>
      )}

      {/* Bottom Navigation Bar (Mobile Only) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 safe-bottom">
        <div className="max-w-lg mx-auto grid grid-cols-5 px-2 pt-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  if (item.id !== 'projects') setSelectedProjectId(null);
                }}
                className={`flex flex-col items-center gap-0.5 py-1 rounded-xl transition ${
                  active ? 'text-teal-700' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl transition ${
                    active ? 'bg-teal-50 text-teal-700' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 lg:top-20 left-1/2 lg:left-[calc(50%+8rem)] -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}

      {/* Quick Entry Modal */}
      <QuickEntryModal
        isOpen={entryModal.open}
        defaults={entryModal.defaults}
        projects={projects}
        knownPeople={knownPeople}
        onClose={() => setEntryModal({ open: false, defaults: {} })}
        onSave={handleAddTransaction}
      />

      {/* Repayment Modal (Full or Installment) */}
      <RepaymentModal
        personLedger={repayTarget}
        projects={projects}
        onClose={() => setRepayTarget(null)}
        onSave={handleAddTransaction}
      />
    </div>
  );
}
