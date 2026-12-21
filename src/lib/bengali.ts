const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

const BN_DAYS = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export function toBengaliNumber(input: number | string): string {
  return String(input).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

export function formatBengaliDate(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  const dayName = BN_DAYS[date.getDay()];
  const day = toBengaliNumber(date.getDate());
  const month = BN_MONTHS[date.getMonth()];
  const year = toBengaliNumber(date.getFullYear());
  return `${dayName}, ${day} ${month} ${year}`;
}

export function formatEnglishDate(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatBengaliDateTime(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  const day = toBengaliNumber(date.getDate());
  const month = BN_MONTHS[date.getMonth()];
  const year = toBengaliNumber(date.getFullYear());
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  const period = hours < 6 ? 'ভোর' : hours < 12 ? 'সকাল' : hours < 15 ? 'দুপুর' : hours < 18 ? 'বিকেল' : hours < 20 ? 'সন্ধ্যা' : 'রাত';
  return `${day} ${month} ${year}, ${period} ${toBengaliNumber(displayHour)}:${toBengaliNumber(minutes)}`;
}

export function formatRelativeBengaliTime(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'এইমাত্র';
  if (diffMins < 60) return `${toBengaliNumber(diffMins)} মিনিট আগে`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${toBengaliNumber(diffHours)} ঘণ্টা আগে`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 7) return `${toBengaliNumber(diffDays)} দিন আগে`;
  return formatBengaliDate(date);
}

export function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

export function isSafeHref(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function slugifyEnglish(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 90);
  return cleaned || `news-${Date.now()}`;
}
