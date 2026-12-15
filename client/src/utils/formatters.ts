import { Kos } from '../types/kostelle';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const FULL_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatRupiah(amount: number): string {
  return `Rp${new Intl.NumberFormat('id-ID').format(Math.max(0, Math.round(amount)))}`;
}

export function getKosTotalWithLaundry(kos: Kos): number {
  return kos.priceInt + kos.electricityFee + kos.waterFee + kos.laundryFee;
}

export function getKosOccupiedRooms(kos: Kos): number {
  return Math.max(0, kos.totalRooms - kos.availableRooms);
}

export function parseDurationMonths(rentalDuration: string): number {
  const match = /(\d+)\s*(bulan|bln)\b/i.exec(rentalDuration);
  const months = match ? parseInt(match[1], 10) : 1;
  return Math.max(1, Number.isNaN(months) ? 1 : months);
}

export function isPendingApplicationStatus(status: string): boolean {
  const lower = status.trim().toLowerCase();
  return lower === 'pending' || lower === 'menunggu acc';
}

export function resolveKosImageSrc(kosId: number, imageRes = '', imageUri = ''): string {
  if (imageUri && imageUri.trim().length > 0) {
    return imageUri;
  }
  switch (imageRes) {
    case 'kos1':
    case 'cemara_residence':
      return '/images/kos1.jpg';
    case 'kos2':
    case 'taman_sari':
      return '/images/kos2.jpg';
    case 'kos3':
      return '/images/kos3.jpeg';
    case 'kos4':
      return '/images/kos4.png';
    default: {
      const idx = ((kosId - 1) % 4 + 4) % 4;
      return ['/images/kos1.jpg', '/images/kos2.jpg', '/images/kos3.jpeg', '/images/kos4.png'][idx];
    }
  }
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIsoDateOrToday(iso: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    const parsed = new Date(y, m - 1, d);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export function addMonthsToDate(date: Date, months: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth() + months, date.getDate());
  return next;
}

export function formatShortDate(date: Date): string {
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatShortMonthYear(date: Date): string {
  return `${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatShortMonth(date: Date): string {
  return SHORT_MONTHS[date.getMonth()];
}

export function formatMonthYear(date: Date): string {
  return `${FULL_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatInvoiceYearMonth(date: Date = new Date()): string {
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatCurrentTimestamp(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${formatShortDate(date)} · ${hh}:${mm}`;
}

export function dateToEpochDay(date: Date): number {
  const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor(utc / 86_400_000);
}

export function isPdfFile(uri: string): boolean {
  const lower = uri.toLowerCase();
  return lower.startsWith('data:application/pdf') || lower.endsWith('.pdf');
}

export function extractFileName(uri: string): string {
  if (!uri) return '';
  if (uri.startsWith('data:')) {
    return isPdfFile(uri) ? 'dokumen_ktp.pdf' : 'lampiran_gambar.jpg';
  }
  const parts = uri.split('/');
  return parts[parts.length - 1] || 'lampiran';
}

export function shortUniqueSuffix(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export function kosPrefix(kosId: number): string {
  switch (kosId) {
    case 1:
      return 'A';
    case 2:
      return 'B';
    case 3:
      return 'C';
    case 4:
      return 'D';
    default:
      return `K${String(kosId).slice(-3)}`;
  }
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email wajib diisi';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Format email tidak valid';
  return null;
}

export function validateFullName(name: string): string | null {
  if (!name.trim()) return 'Nama lengkap wajib diisi';
  if (name.trim().length < 2) return 'Nama minimal 2 karakter';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Kata sandi wajib diisi';
  if (password.length < 6) return 'Kata sandi minimal 6 karakter';
  return null;
}

export function validateConfirmPassword(password: string, confirm: string): string | null {
  if (!confirm) return 'Konfirmasi kata sandi wajib diisi';
  if (password !== confirm) return 'Konfirmasi kata sandi tidak cocok';
  return null;
}
