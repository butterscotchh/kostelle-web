export type UserRole = 'NONE' | 'TENANT' | 'OWNER';

export interface Kos {
  id: number;
  name: string;
  category: string;
  address: string;
  price: string;
  rating: number;
  reviewCount: number;
  distanceToCampus: string;
  facilities: string[];
  imageRes: string;
  imageUri: string;
  priceInt: number;
  electricityFee: number;
  waterFee: number;
  laundryFee: number;
  availableRooms: number;
  totalRooms: number;
  roomType: 'Putri' | 'Putra' | 'Campur' | string;
  distanceMeters: number;
  latitude: number;
  longitude: number;
  isFavorite: boolean;
}

export interface RoomUnit {
  uuid: string;
  kosId: number;
  roomNumber: string;
  isOccupied: boolean;
  tenantName: string;
  updatedAt: number;
  isDeleted?: boolean;
}

export interface RentalApplication {
  id: string;
  kosId: number;
  kosName: string;
  roomNumber: string;
  monthlyPrice: number;
  fullName: string;
  phoneNumber: string;
  email: string;
  rentalDuration: string;
  startDate: string;
  startDateIso: string;
  notes: string;
  status: 'Pending' | 'Disetujui' | 'Ditolak' | 'Dibatalkan' | string;
  invoiceId: string;
  submittedAt: string;
  ktpImageUri: string;
}

export interface Invoice {
  invoiceId: string;
  kosName: string;
  roomNumber: string;
  period: string;
  dueDate: string;
  rentAmount: number;
  electricityFee: number;
  waterFee: number;
  laundryFee: number;
  totalAmount: number;
  status: 'Belum dibayar' | 'Menunggu Verifikasi' | 'Lunas' | 'Dibatalkan' | string;
  vaNumber: string;
  kosId: number;
  tenantName: string;
  tenantEmail: string;
  applicationId: string;
  monthIndex: number;
  durationMonths: number;
  dueDateEpochDay: number;
  paymentProofUri: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: 'BILL' | 'PAYMENT' | 'STATUS' | string;
  statusBadge?: string;
  isPaid: boolean;
  recipientEmail: string;
}

export interface RegisteredAccount {
  email: string;
  password?: string;
  fullName: string;
  role: UserRole;
  phoneNumber: string;
  address: string;
  occupationOrBusiness: string;
  emergencyOrBankInfo: string;
  bio: string;
  profileImageUri: string;
}

export interface UserSession {
  isLoggedIn: boolean;
  isGuest: boolean;
  userId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  occupationOrBusiness: string;
  emergencyOrBankInfo: string;
  bio: string;
  profileImageUri: string;
  role: UserRole;
}
