export const DEFAULT_SHEETS_URL =
  'https://script.google.com/macros/s/AKfycbxW2lrpa--PvFwx4jZq_zucx5XMV3sdK9FX8SihiAwv1iWtDdUTkryP_ytJOT0wbUOp/exec';

const STORAGE_KEYS = {
  transactions: 'amar_hisab_transactions_v1',
  projects: 'amar_hisab_projects_v1',
  sheetsUrl: 'amar_hisab_sheets_url_v1',
  syncPin: 'amar_hisab_sync_pin_v1',
  lastSync: 'amar_hisab_last_sync_v1',
  autoSync: 'amar_hisab_auto_sync_v1',
  pendingSync: 'amar_hisab_pending_sync_v1',
};

export function loadLocalState() {
  try {
    const rawTx = localStorage.getItem(STORAGE_KEYS.transactions);
    const rawProj = localStorage.getItem(STORAGE_KEYS.projects);
    const transactions = rawTx ? JSON.parse(rawTx) : [];
    const projects = rawProj ? JSON.parse(rawProj) : [];
    const storedUrl = (localStorage.getItem(STORAGE_KEYS.sheetsUrl) || '').trim();
    return {
      transactions: Array.isArray(transactions) ? transactions : [],
      projects: Array.isArray(projects) ? projects : [],
      sheetsUrl: storedUrl || DEFAULT_SHEETS_URL,
      syncPin: localStorage.getItem(STORAGE_KEYS.syncPin) || '',
      lastSync: localStorage.getItem(STORAGE_KEYS.lastSync) || '',
      autoSync: localStorage.getItem(STORAGE_KEYS.autoSync) !== 'false',
      pendingSync: localStorage.getItem(STORAGE_KEYS.pendingSync) === 'true',
    };
  } catch {
    return {
      transactions: [],
      projects: [],
      sheetsUrl: DEFAULT_SHEETS_URL,
      syncPin: '',
      lastSync: '',
      autoSync: true,
      pendingSync: false,
    };
  }
}

export function saveTransactions(transactions) {
  localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
}

export function saveProjects(projects) {
  localStorage.setItem(STORAGE_KEYS.projects, JSON.stringify(projects));
}

export function saveSyncSettings({ sheetsUrl, syncPin, lastSync, autoSync, pendingSync }) {
  if (sheetsUrl !== undefined) {
    const finalUrl = String(sheetsUrl || '').trim() || DEFAULT_SHEETS_URL;
    localStorage.setItem(STORAGE_KEYS.sheetsUrl, finalUrl);
  }
  if (syncPin !== undefined) localStorage.setItem(STORAGE_KEYS.syncPin, syncPin);
  if (lastSync !== undefined) localStorage.setItem(STORAGE_KEYS.lastSync, lastSync);
  if (autoSync !== undefined) localStorage.setItem(STORAGE_KEYS.autoSync, String(autoSync));
  if (pendingSync !== undefined) localStorage.setItem(STORAGE_KEYS.pendingSync, String(pendingSync));
}

/**
 * Push full snapshot to Google Sheets via Apps Script Web App.
 * Uses text/plain content-type to avoid CORS preflight failures.
 */
export async function pushToGoogleSheets(url, transactions, projects, pin = '') {
  if (!url || !url.trim()) {
    throw new Error('Google Apps Script Web App URL দিন।');
  }
  const cleanUrl = url.trim();
  const res = await fetch(cleanUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'sync',
      pin: String(pin || '').trim(),
      transactions,
      projects,
    }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Google Sheet-এ সেভ করা যায়নি।`);
  }
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.error || 'Google Sheet sync failed');
  }
  return data;
}

/**
 * Pull latest snapshot from Google Sheets.
 */
export async function pullFromGoogleSheets(url, pin = '') {
  if (!url || !url.trim()) {
    throw new Error('Google Apps Script Web App URL দিন।');
  }
  const cleanUrl = url.trim();
  const pinParam = pin ? `&pin=${encodeURIComponent(String(pin).trim())}` : '';
  const res = await fetch(`${cleanUrl}?action=pull${pinParam}&t=${Date.now()}`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Google Sheet থেকে ডেটা আনা যায়নি।`);
  }
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.error || 'Google Sheet pull failed');
  }
  return data;
}

export function exportTransactionsToCSV(transactions, projects) {
  const projMap = Object.fromEntries(projects.map((p) => [p.id, p.name]));
  const headers = ['Date', 'Person', 'Direction', 'Category', 'Amount', 'Project', 'Note', 'Repayment'];
  const rows = transactions.map((t) => [
    t.date,
    `"${String(t.person || '').replace(/"/g, '""')}"`,
    t.direction === 'give' ? 'Given (আমি দিলাম)' : 'Taken (আমি নিলাম)',
    t.category,
    t.amount,
    `"${String(projMap[t.projectId] || '').replace(/"/g, '""')}"`,
    `"${String(t.note || '').replace(/"/g, '""')}"`,
    t.isRepayment ? 'Yes' : 'No',
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `amar-hisab-backup-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportFullBackupJSON(transactions, projects) {
  const blob = new Blob(
    [JSON.stringify({ app: 'amar-hisab', version: 1, exportedAt: new Date().toISOString(), transactions, projects }, null, 2)],
    { type: 'application/json' }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `amar-hisab-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
