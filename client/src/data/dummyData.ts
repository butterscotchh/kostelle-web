import {
  Invoice,
  Kos,
  NotificationItem,
  RegisteredAccount,
  RentalApplication,
  RoomUnit,
} from '../types/kostelle';
import { getKosOccupiedRooms, kosPrefix } from '../utils/formatters';

export const INITIAL_KOS_LIST: Kos[] = [
  {
    id: 1,
    name: 'Kos Cemara Residence',
    category: 'Putri · 3 kamar',
    address: 'Jl. Kaliurang Km 4,5, Sleman, Yogyakarta',
    price: 'Rp1.200.000 /bulan',
    rating: 4.8,
    reviewCount: 32,
    distanceToCampus: '800 m ke UGM',
    facilities: ['AC', 'Wi-Fi', 'KM dalam', '3 x 4 m'],
    imageRes: 'kos1',
    imageUri: '',
    priceInt: 1200000,
    electricityFee: 100000,
    waterFee: 50000,
    laundryFee: 75000,
    availableRooms: 3,
    totalRooms: 10,
    roomType: 'Putri',
    distanceMeters: 800,
    latitude: -7.7638,
    longitude: 110.3777,
    isFavorite: false,
  },
  {
    id: 2,
    name: 'Kos Taman Sari',
    category: 'Campur · 2 kamar',
    address: 'Jl. Pogung Baru, Sinduadi, Mlati, Sleman',
    price: 'Rp1.350.000 /bulan',
    rating: 4.7,
    reviewCount: 24,
    distanceToCampus: '1,2 km ke UGM',
    facilities: ['AC', 'Wi-Fi', 'KM dalam', 'Parkir'],
    imageRes: 'kos2',
    imageUri: '',
    priceInt: 1350000,
    electricityFee: 100000,
    waterFee: 50000,
    laundryFee: 75000,
    availableRooms: 2,
    totalRooms: 8,
    roomType: 'Campur',
    distanceMeters: 1200,
    latitude: -7.7621,
    longitude: 110.3712,
    isFavorite: false,
  },
  {
    id: 3,
    name: 'Kos Melati Eksklusif',
    category: 'Putri · 4 kamar',
    address: 'Jl. Pandega Marta No. 12, Depok, Sleman',
    price: 'Rp1.450.000 /bulan',
    rating: 4.9,
    reviewCount: 41,
    distanceToCampus: '650 m ke UGM',
    facilities: ['AC', 'Wi-Fi', 'KM dalam', 'Dapur'],
    imageRes: 'kos3',
    imageUri: '',
    priceInt: 1450000,
    electricityFee: 120000,
    waterFee: 50000,
    laundryFee: 75000,
    availableRooms: 4,
    totalRooms: 12,
    roomType: 'Putri',
    distanceMeters: 650,
    latitude: -7.7567,
    longitude: 110.3749,
    isFavorite: false,
  },
  {
    id: 4,
    name: 'Kos Graha Mandiri',
    category: 'Putra · 2 kamar',
    address: 'Jl. Agro No. 8, Karangmalang, Sleman',
    price: 'Rp1.650.000 /bulan',
    rating: 4.6,
    reviewCount: 19,
    distanceToCampus: '950 m ke UGM',
    facilities: ['AC', 'Wi-Fi', 'KM dalam', 'Parkir', 'Meja Kerja'],
    imageRes: 'kos4',
    imageUri: '',
    priceInt: 1650000,
    electricityFee: 125000,
    waterFee: 50000,
    laundryFee: 80000,
    availableRooms: 2,
    totalRooms: 6,
    roomType: 'Putra',
    distanceMeters: 950,
    latitude: -7.7729,
    longitude: 110.3842,
    isFavorite: false,
  },
];

export const INITIAL_INVOICES: Invoice[] = [
  {
    invoiceId: 'INV-202611-A07',
    kosName: 'Kos Cemara Residence',
    roomNumber: 'A-07',
    period: 'Bulan 2/6 · Nov 2026',
    dueDate: '1 Nov 2026',
    rentAmount: 1200000,
    electricityFee: 100000,
    waterFee: 50000,
    laundryFee: 75000,
    totalAmount: 1425000,
    status: 'Belum dibayar',
    vaNumber: '8808 0123 4567 8901',
    kosId: 1,
    tenantName: 'Nadia Putri',
    tenantEmail: 'nadia.putri@mail.umn.ac.id',
    applicationId: 'APP-2026-001',
    monthIndex: 2,
    durationMonths: 6,
    dueDateEpochDay: 20758,
    paymentProofUri: '',
  },
  {
    invoiceId: 'INV-202610-A07',
    kosName: 'Kos Cemara Residence',
    roomNumber: 'A-07',
    period: 'Bulan 1/6 · Okt 2026',
    dueDate: '1 Okt 2026',
    rentAmount: 1200000,
    electricityFee: 100000,
    waterFee: 50000,
    laundryFee: 75000,
    totalAmount: 1425000,
    status: 'Lunas',
    vaNumber: '8808 0123 4567 8901',
    kosId: 1,
    tenantName: 'Nadia Putri',
    tenantEmail: 'nadia.putri@mail.umn.ac.id',
    applicationId: 'APP-2026-001',
    monthIndex: 1,
    durationMonths: 6,
    dueDateEpochDay: 20727,
    paymentProofUri: '',
  },
  {
    invoiceId: 'INV-202610-C02',
    kosName: 'Kos Melati Eksklusif',
    roomNumber: 'C-02',
    period: 'Bulan 1/1 · Okt 2026',
    dueDate: '5 Okt 2026',
    rentAmount: 1450000,
    electricityFee: 120000,
    waterFee: 50000,
    laundryFee: 75000,
    totalAmount: 1695000,
    status: 'Lunas',
    vaNumber: '8808 0123 4567 8902',
    kosId: 3,
    tenantName: 'Sinta Maharani',
    tenantEmail: 'sinta.maharani@mail.umn.ac.id',
    applicationId: '',
    monthIndex: 1,
    durationMonths: 1,
    dueDateEpochDay: 20731,
    paymentProofUri: '',
  },
];

export const INITIAL_APPLICATIONS: RentalApplication[] = [
  {
    id: 'APP-2026-002',
    kosId: 2,
    kosName: 'Kos Taman Sari',
    roomNumber: 'B-03',
    monthlyPrice: 1350000,
    fullName: 'Raka Pratama',
    phoneNumber: '081398765432',
    email: 'raka.pratama@mail.umn.ac.id',
    rentalDuration: '6 Bulan',
    startDate: '10 Des 2026',
    startDateIso: '2026-12-10',
    notes: 'Mohon kamar dekat area parkir motor',
    status: 'Pending',
    invoiceId: '',
    submittedAt: '6 Des 2026',
    ktpImageUri: '',
  },
  {
    id: 'APP-2026-001',
    kosId: 1,
    kosName: 'Kos Cemara Residence',
    roomNumber: 'A-07',
    monthlyPrice: 1200000,
    fullName: 'Nadia Putri',
    phoneNumber: '081234567890',
    email: 'nadia.putri@mail.umn.ac.id',
    rentalDuration: '6 Bulan',
    startDate: '1 Okt 2026',
    startDateIso: '2026-10-01',
    notes: 'Lantai 2 dekat jendela',
    status: 'Disetujui',
    invoiceId: 'INV-202611-A07',
    submittedAt: '28 Sep 2026',
    ktpImageUri: '',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'INV-202611-A07',
    title: 'Pengingat tagihan November',
    description: 'INV-202611-A07 · Rp1.425.000 jatuh tempo 1 Nov 2026',
    timestamp: '1 Nov 2026 · 08:00',
    type: 'BILL',
    statusBadge: 'Jatuh Tempo',
    isPaid: false,
    recipientEmail: 'nadia.putri@mail.umn.ac.id',
  },
  {
    id: 'NOTIF-202610-NEW',
    title: 'Tagihan bulan November diterbitkan',
    description: 'Tagihan INV-202611-A07 siap dibayar melalui BCA VA atau QRIS',
    timestamp: '25 Okt 2026 · 08:00',
    type: 'BILL',
    statusBadge: 'Belum Bayar',
    isPaid: false,
    recipientEmail: 'nadia.putri@mail.umn.ac.id',
  },
  {
    id: 'INV-202610-A07',
    title: 'Pembayaran Oktober lunas',
    description: 'INV-202610-A07 · Rp1.425.000 diterima melalui BCA Virtual Account',
    timestamp: '30 Sep 2026 · 14:32',
    type: 'PAYMENT',
    statusBadge: 'Lunas',
    isPaid: true,
    recipientEmail: 'nadia.putri@mail.umn.ac.id',
  },
];

export const INITIAL_ACCOUNTS: Record<string, RegisteredAccount> = {
  'nadia.putri@mail.umn.ac.id': {
    email: 'nadia.putri@mail.umn.ac.id',
    password: 'password123',
    fullName: 'Nadia Putri',
    role: 'TENANT',
    phoneNumber: '081234567890',
    address: 'Sleman, Yogyakarta',
    occupationOrBusiness: 'Mahasiswa UGM',
    emergencyOrBankInfo: 'Ibu Sari · 081298765432',
    bio: 'Mahasiswi tingkat akhir, mencari kos tenang dekat kampus.',
    profileImageUri: '',
  },
  'pemilik@kostelle.id': {
    email: 'pemilik@kostelle.id',
    password: 'password123',
    fullName: 'Ibu Ratna Wijaya',
    role: 'OWNER',
    phoneNumber: '081122334455',
    address: 'Jl. Kaliurang Km 4,5, Sleman',
    occupationOrBusiness: 'Kostelle Properti',
    emergencyOrBankInfo: 'BCA 8808012345',
    bio: 'Pengelola properti kos eksklusif area Sleman & UGM.',
    profileImageUri: '',
  },
};

export function generateInitialRoomUnits(): RoomUnit[] {
  const knownOccupants = new Map<string, string>();
  INITIAL_APPLICATIONS.filter((a) => a.status === 'Disetujui' && a.fullName).forEach((a) => {
    knownOccupants.set(`${a.kosId}:${a.roomNumber}`, a.fullName);
  });
  INITIAL_INVOICES.filter((i) => i.tenantName).forEach((i) => {
    const key = `${i.kosId}:${i.roomNumber}`;
    if (!knownOccupants.has(key)) {
      knownOccupants.set(key, i.tenantName);
    }
  });

  const now = Date.now();
  const units: RoomUnit[] = [];

  INITIAL_KOS_LIST.forEach((kos) => {
    const prefix = kosPrefix(kos.id);
    const total = kos.totalRooms;
    const targetOccupied = Math.min(total, Math.max(0, getKosOccupiedRooms(kos)));
    const slots = Array.from({ length: total }, (_, idx) => {
      const roomNum = `${prefix}-${String(idx + 1).padStart(2, '0')}`;
      const knownName = knownOccupants.get(`${kos.id}:${roomNum}`) || '';
      return { roomNum, knownName };
    });

    const knownCount = slots.filter((s) => s.knownName !== '').length;
    let remainingGeneric = Math.max(0, targetOccupied - knownCount);

    slots.forEach(({ roomNum, knownName }) => {
      const occupied = knownName !== '' || remainingGeneric > 0;
      if (!knownName && occupied) {
        remainingGeneric--;
      }
      units.push({
        uuid: `room-${kos.id}-${roomNum}`,
        kosId: kos.id,
        roomNumber: roomNum,
        isOccupied: occupied,
        tenantName: knownName || (occupied ? `Penghuni ${roomNum}` : ''),
        updatedAt: now,
        isDeleted: false,
      });
    });
  });

  return units;
}
