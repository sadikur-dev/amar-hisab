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
} from 'lucide-react';
import {
  DEFAULT_PROJECTS,
  DEFAULT_TRANSACTIONS,
} from './lib/types';
import {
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
      reason = ''
    ) => {
      const targetUrl = (urlOverride !== undefined ? urlOverride : sheetsUrl).trim();
      if (!targetUrl) {
        if (!silent) {
          setSyncStatus('error');
          setSyncMessage('আগে Google Apps Script URL দিয়ে সেভ করুন।');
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

      if (syncingRef.current) return false;
      syncingRef.current = true;
      setSyncStatus('syncing');
      if (!silent) setSyncMessage('Google Sheet-এ সিঙ্ক হচ্ছে...');
      try {
        const res = await pushToGoogleSheets(targetUrl, nextTx, nextProj);
        const ts = res.syncedAt || new Date().toISOString();
        setLastSync(ts);
        markPendingSync(false);
        saveSyncSettings({ lastSync: ts, pendingSync: false });
        setSyncStatus('ok');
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
        setSyncMessage(
          (err.message || 'সিঙ্ক ব্যর্থ হয়েছে।') + ' (অপেক্ষমাণ আছে — পরে অটো চেষ্টা হবে)'
        );
        return false;
      } finally {
        syncingRef.current = false;
      }
    },
    [sheetsUrl, transactions, projects, showToast, markPendingSync]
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
    async (urlOverride) => {
      const targetUrl = (urlOverride !== undefined ? urlOverride : sheetsUrl).trim();
      if (!targetUrl) {
        setSyncStatus('error');
        setSyncMessage('আগে Google Apps Script URL দিয়ে সেভ করুন।');
        return;
      }
      setSyncStatus('syncing');
      setSyncMessage('Google Sheet থেকে ডেটা আনা হচ্ছে...');
      try {
        const res = await pullFromGoogleSheets(targetUrl);
        if (Array.isArray(res.transactions)) setTransactions(res.transactions);
        if (Array.isArray(res.projects) && res.projects.length > 0) setProjects(res.projects);
        const ts = res.syncedAt || new Date().toISOString();
        setLastSync(ts);
        saveSyncSettings({ lastSync: ts });
        setSyncStatus('ok');
        setSyncMessage('Google Sheet থেকে সর্বশেষ হিসাব লোড হয়েছে!');
        showToast('Sheet থেকে ডেটা আপডেট হয়েছে');
      } catch (err) {
        setSyncStatus('error');
        setSyncMessage(err.message || 'ডেটা আনতে সমস্যা হয়েছে।');
      }
    },
    [sheetsUrl, showToast]
  );

  const handleSaveSheetsSettings = (patch) => {
    if (patch.sheetsUrl !== undefined) setSheetsUrl(patch.sheetsUrl);
    if (patch.autoSync !== undefined) setAutoSync(patch.autoSync);
    saveSyncSettings(patch);
    showToast('সেটিংস সেভ হয়েছে');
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
    if (Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
    if (Array.isArray(parsed.projects) && parsed.projects.length > 0) setProjects(parsed.projects);
    showToast('ব্যাকআপ রিস্টোর হয়েছে');
  };

  const ledger = useMemo(() => computePersonLedgers(transactions), [transactions]);
  const projectSummaries = useMemo(
    () => computeProjectSummaries(projects, transactions),
    [projects, transactions]
  );
  const stats = useMemo(() => computeOverallStats(transactions), [transactions]);
  const projectMap = useMemo(
    () => Object.fromEntries(projects.map((p) => [p.id, p.name])),
    [projects]
  );
  const knownPeople = useMemo(() => ledger.people.map((p) => p.person), [ledger.people]);
  const recentTransactions = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))
        .slice(0, 6),
    [transactions]
  );

  const openEntry = (defaults = {}) => setEntryModal({ open: true, defaults });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="Amar Hisab" className="w-8 h-8 rounded-xl shadow-xs" />
            <div>
              <h1 className="text-base font-extrabold text-slate-900 leading-tight">আমার হিসাব</h1>
              <p className="text-[10px] text-slate-500 font-medium leading-none">
                দেনা-পাওনা ও কাজের ডিজিটাল খাতা
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isOnline && (
              <span
                title="ইন্টারনেট নেই — ডেটা অ্যাপে সেভ হচ্ছে"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold"
              >
                <WifiOff className="w-3.5 h-3.5" /> অফলাইন
              </span>
            )}
            {isOnline && pendingSync && sheetsUrl && (
              <button
                onClick={() => runPushSync()}
                title="অপেক্ষমাণ ডেটা Sheet-এ পাঠান"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold hover:bg-amber-100"
              >
                <CloudUpload className="w-3.5 h-3.5" /> সিঙ্ক বাকি
              </button>
            )}
            {sheetsUrl && isOnline && !pendingSync && (
              <button
                onClick={() => runPushSync()}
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
              className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition"
            >
              <Plus className="w-4 h-4" /> এন্ট্রি
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 pt-4 pb-24">
        {tab === 'home' && (
          <DashboardView
            ledger={ledger}
            stats={stats}
            projectSummaries={projectSummaries}
            recentTransactions={recentTransactions}
            projectMap={projectMap}
            sheetsUrl={sheetsUrl}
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
            onDeleteProject={handleDeleteProject}
            onAddEntryForProject={(projectId) =>
              openEntry({ projectId, category: 'responsibility' })
            }
            onDeleteTx={handleDeleteTransaction}
          />
        )}

        {tab === 'history' && (
          <HistoryView
            transactions={transactions}
            projectMap={projectMap}
            onDeleteTx={handleDeleteTransaction}
          />
        )}

        {tab === 'settings' && (
          <SettingsView
            sheetsUrl={sheetsUrl}
            lastSync={lastSync}
            autoSync={autoSync}
            syncStatus={syncStatus}
            syncMessage={syncMessage}
            transactions={transactions}
            projects={projects}
            onSaveSheetsSettings={handleSaveSheetsSettings}
            onPushToSheets={(url) => runPushSync(url)}
            onPullFromSheets={(url) => runPullSync(url)}
            onImportJSON={handleImportJSON}
            onResetSampleData={() => {
              setTransactions(DEFAULT_TRANSACTIONS);
              setProjects(DEFAULT_PROJECTS);
              showToast('ডেমো ডেটা লোড হয়েছে');
            }}
            onClearAllData={() => {
              setTransactions([]);
              showToast('সব লেনদেন মুছে ফেলা হয়েছে');
            }}
          />
        )}
      </main>

      {/* Floating Add Button (Mobile Thumb Friendly) */}
      {tab !== 'settings' && (
        <button
          onClick={() => openEntry()}
          aria-label="নতুন হিসাব যোগ করুন"
          className="fixed bottom-[88px] right-4 sm:right-[calc(50%-224px)] z-30 w-14 h-14 rounded-full bg-teal-600 hover:bg-teal-700 active:scale-95 text-white shadow-xl shadow-teal-600/30 flex items-center justify-center transition"
        >
          <Plus className="w-7 h-7" />
        </button>
      )}

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 safe-bottom">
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
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg">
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
