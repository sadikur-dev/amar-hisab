export const CATEGORIES = [
  {
    id: 'loan',
    label: 'ধার',
    subLabel: 'Loan',
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    activeColor: 'bg-amber-500 text-white border-amber-500 shadow-sm',
  },
  {
    id: 'gift',
    label: 'গিফট',
    subLabel: 'Gift',
    color: 'text-pink-700 bg-pink-50 border-pink-200',
    activeColor: 'bg-pink-500 text-white border-pink-500 shadow-sm',
  },
  {
    id: 'responsibility',
    label: 'দায়িত্ব',
    subLabel: 'পরিবার',
    color: 'text-teal-700 bg-teal-50 border-teal-200',
    activeColor: 'bg-teal-600 text-white border-teal-600 shadow-sm',
  },
  {
    id: 'other',
    label: 'অন্যান্য',
    subLabel: 'Other',
    color: 'text-slate-700 bg-slate-100 border-slate-200',
    activeColor: 'bg-slate-700 text-white border-slate-700 shadow-sm',
  },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export const PROJECT_COLORS = [
  { id: 'teal', label: 'টিল', gradient: 'from-teal-600 to-emerald-600', light: 'bg-teal-50 text-teal-700' },
  { id: 'blue', label: 'নীল', gradient: 'from-blue-600 to-indigo-600', light: 'bg-blue-50 text-blue-700' },
  { id: 'violet', label: 'বেগুনি', gradient: 'from-violet-600 to-purple-600', light: 'bg-violet-50 text-violet-700' },
  { id: 'amber', label: 'কমলা', gradient: 'from-amber-500 to-orange-600', light: 'bg-amber-50 text-amber-700' },
  { id: 'rose', label: 'গোলাপি', gradient: 'from-rose-500 to-pink-600', light: 'bg-rose-50 text-rose-700' },
];

export const PROJECT_ICONS = [
  { id: 'home', label: 'বাড়ি' },
  { id: 'bike', label: 'বাইক' },
  { id: 'smartphone', label: 'মোবাইল' },
  { id: 'briefcase', label: 'কাজ/ব্যবসা' },
  { id: 'heart', label: 'পরিবার' },
  { id: 'target', label: 'লক্ষ্য' },
];

export function getTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export function formatBDT(amount) {
  const num = Number(amount) || 0;
  return '৳ ' + Math.round(num).toLocaleString('en-IN');
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '';
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

export function generateId(prefix = 'tx') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
