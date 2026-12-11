import { ExpenseCategory, Language } from '../types/estate';

const SINHALA_MONTHS = [
  'ජනවාරි',
  'පෙබරවාරි',
  'මාර්තු',
  'අප්‍රේල්',
  'මැයි',
  'ජූනි',
  'ජූලි',
  'අගෝස්තු',
  'සැප්තැම්බර්',
  'ඔක්තෝබර්',
  'නොවැම්බර්',
  'දෙසැම්බර්',
];

const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAYS_SHORT: Record<Language, string[]> = {
  si: ['ඉරි', 'සඳු', 'අඟ', 'බදා', 'බ්‍රහස්', 'සිකු', 'සෙන'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

export function formatYearMonthLabel(yearMonth: string, lang: Language): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  if (lang === 'si') {
    return `${y} ${SINHALA_MONTHS[m - 1]}`;
  }
  return `${ENGLISH_MONTHS[m - 1]} ${y}`;
}

export function formatDateFriendly(isoDate: string, lang: Language): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  if (lang === 'si') {
    return `${y} ${SINHALA_MONTHS[m - 1]} ${d}`;
  }
  return `${ENGLISH_MONTHS[m - 1].slice(0, 3)} ${d}, ${y}`;
}

export function getAvailableMonths(extraYearMonths: string[] = []): string[] {
  const base = ['2026-10', '2026-11', '2026-12', '2027-01'];
  const now = new Date();
  for (let offset = -3; offset <= 1; offset++) {
    const dt = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    base.push(ym);
  }
  const set = new Set([...base, ...extraYearMonths]);
  return Array.from(set).sort().reverse();
}

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, { si: string; en: string }> = {
  ammonia_acid: { si: 'ඇමෝනියා / කෙමිකල්', en: 'Ammonia & Chemicals' },
  fertilizer: { si: 'රබර් පොහොර', en: 'Fertilizer' },
  weeding_labor: { si: 'වත්ත එළිපෙහෙළි කිරීම්', en: 'Weeding & Clearing' },
  equipment: { si: 'කිරි පිහි / කෝප්ප / උපකරණ', en: 'Knives, Cups & Tools' },
  transport: { si: 'ප්‍රවාහන වියදම්', en: 'Transport' },
  other: { si: 'වෙනත් වියදම්', en: 'Other Expenses' },
};

export function t(lang: Language, si: string, en: string): string {
  return lang === 'si' ? si : en;
}
