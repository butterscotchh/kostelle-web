import { Kos, RoomUnit } from '../types';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatRupiah(amount: number): string {
  return `Rp${new Intl.NumberFormat('id-ID').format(Math.max(0, Math.round(amount)))}`;
}

export function getKosTotalWithLaundry(kos: Kos): number {
  return kos.priceInt + kos.electricityFee + kos.waterFee + kos.laundryFee;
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

export function parseIsoDateOrToday(iso: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    const parsed = new Date(y, m - 1, d);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export function addMonthsToDate(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, date.getDate());
}

export function formatShortDate(date: Date): string {
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatShortMonthYear(date: Date): string {
  return `${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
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

export function reconcileKosWithRooms(kosList: Kos[], roomUnits: RoomUnit[]): Kos[] {
  return kosList.map((kos) => {
    const activeRooms = roomUnits.filter((r) => r.kosId === kos.id && !r.isDeleted);
    if (activeRooms.length === 0) {
      return {
        ...kos,
        price: `${formatRupiah(kos.priceInt)} /bulan`,
        category: `${kos.roomType} · ${kos.availableRooms} kamar`,
      };
    }
    const totalRooms = activeRooms.length;
    const availableRooms = activeRooms.filter((r) => !r.isOccupied).length;
    return {
      ...kos,
      totalRooms,
      availableRooms,
      price: `${formatRupiah(kos.priceInt)} /bulan`,
      category: `${kos.roomType} · ${availableRooms} kamar`,
    };
  });
}
