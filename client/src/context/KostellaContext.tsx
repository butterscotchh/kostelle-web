import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_ACCOUNTS,
  INITIAL_APPLICATIONS,
  INITIAL_INVOICES,
  INITIAL_KOS_LIST,
  INITIAL_NOTIFICATIONS,
  generateInitialRoomUnits,
} from '../data/dummyData';
import {
  ApplicationForm,
  GpsUiState,
  Invoice,
  Kos,
  NotificationItem,
  RegisteredAccount,
  RentalApplication,
  RoomUnit,
  SearchFilterState,
  UserCoordinates,
  UserRole,
  UserSession,
} from '../types/kostelle';
import {
  addMonthsToDate,
  dateToEpochDay,
  formatCurrentTimestamp,
  formatInvoiceYearMonth,
  formatRupiah,
  formatShortDate,
  formatShortMonthYear,
  getKosTotalWithLaundry,
  isPendingApplicationStatus,
  kosPrefix,
  parseDurationMonths,
  parseIsoDateOrToday,
  shortUniqueSuffix,
} from '../utils/formatters';
import { calculateDistanceMeters } from '../utils/location';

const STORAGE_KEYS = {
  kosList: 'kostelle_v1_kos_list',
  roomUnits: 'kostelle_v1_room_units',
  applications: 'kostelle_v1_applications',
  invoices: 'kostelle_v1_invoices',
  notifications: 'kostelle_v1_notifications',
  accounts: 'kostelle_v1_accounts',
  session: 'kostelle_v1_session',
};

const EMPTY_SESSION: UserSession = {
  isLoggedIn: false,
  isGuest: false,
  userId: '',
  fullName: '',
  email: '',
  phoneNumber: '',
  address: '',
  occupationOrBusiness: '',
  emergencyOrBankInfo: '',
  bio: '',
  profileImageUri: '',
  role: 'NONE',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function reconcileKosWithRooms(kosList: Kos[], roomUnits: RoomUnit[]): Kos[] {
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

export interface KosFormPayload {
  id?: number;
  name: string;
  address: string;
  roomType: 'Putri' | 'Putra' | 'Campur' | string;
  priceInt: number;
  electricityFee: number;
  waterFee: number;
  laundryFee: number;
  totalRooms: number;
  availableRooms: number;
  distanceToCampus: string;
  facilities: string[];
  latitude: number;
  longitude: number;
  imageUri: string;
  imageRes?: string;
}

export interface CreateOwnerInvoicePayload {
  kosId: number;
  roomNumber: string;
  tenantName: string;
  tenantEmail: string;
  period: string;
  dueDate: string;
  dueDateIso?: string;
  rentAmount: number;
  electricityFee: number;
  waterFee: number;
  laundryFee: number;
}

export interface ActionResult {
  ok: boolean;
  message?: string;
}

interface KostellaContextValue {
  kosList: Kos[];
  roomUnits: RoomUnit[];
  applications: RentalApplication[];
  invoices: Invoice[];
  notifications: NotificationItem[];
  userSession: UserSession;
  gpsState: GpsUiState;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  searchFilters: SearchFilterState;
  setSearchFilters: React.Dispatch<React.SetStateAction<SearchFilterState>>;
  pendingRentKosId: number | null;
  setPendingRentKosId: (kosId: number | null) => void;

  // Auth & Profile
  enterAsGuestTenant: () => void;
  signInWithRole: (email: string, password: string, role: UserRole) => ActionResult;
  registerWithRole: (
    fullName: string,
    email: string,
    password: string,
    role: UserRole,
    phoneNumber?: string
  ) => ActionResult;
  resetPasswordDirect: (email: string, newPassword: string) => ActionResult;
  signOut: () => void;
  updateProfile: (updates: Partial<UserSession>) => ActionResult;

  // Discovery & GPS
  refreshUserLocation: () => void;
  useCampusMockLocation: () => void;
  toggleFavorite: (kosId: number) => void;
  getKosById: (kosId: number) => Kos | undefined;

  // Tenant Rental & Billing
  hasPendingApplicationForCurrentUser: boolean;
  submitApplication: (kosId: number, form: ApplicationForm) => ActionResult & { applicationId?: string };
  cancelPendingApplicationByTenant: (applicationId: string) => ActionResult;
  submitInvoicePayment: (invoiceId: string, proofUri: string, methodName: string) => ActionResult;

  // Owner Management
  approveApplication: (applicationId: string) => ActionResult;
  rejectApplication: (applicationId: string) => ActionResult;
  updateRoomOccupant: (uuid: string, isOccupied: boolean, tenantName: string) => ActionResult;
  addOrUpdateKos: (payload: KosFormPayload) => ActionResult;
  deleteKos: (kosId: number) => ActionResult;
  createOwnerInvoice: (payload: CreateOwnerInvoicePayload) => ActionResult;
  verifyInvoicePaidByOwner: (invoiceId: string) => ActionResult;
}

const KostellaContext = createContext<KostellaContextValue | undefined>(undefined);

export const KostellaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [roomUnits, setRoomUnits] = useState<RoomUnit[]>(() =>
    readStorage<RoomUnit[]>(STORAGE_KEYS.roomUnits, generateInitialRoomUnits())
  );
  const [kosList, setKosList] = useState<Kos[]>(() => {
    const storedKos = readStorage<Kos[]>(STORAGE_KEYS.kosList, INITIAL_KOS_LIST);
    const storedRooms = readStorage<RoomUnit[]>(STORAGE_KEYS.roomUnits, generateInitialRoomUnits());
    return reconcileKosWithRooms(storedKos, storedRooms);
  });
  const [applications, setApplications] = useState<RentalApplication[]>(() =>
    readStorage<RentalApplication[]>(STORAGE_KEYS.applications, INITIAL_APPLICATIONS)
  );
  const [invoices, setInvoices] = useState<Invoice[]>(() =>
    readStorage<Invoice[]>(STORAGE_KEYS.invoices, INITIAL_INVOICES)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    readStorage<NotificationItem[]>(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );
  const [accounts, setAccounts] = useState<Record<string, RegisteredAccount>>(() =>
    readStorage<Record<string, RegisteredAccount>>(STORAGE_KEYS.accounts, INITIAL_ACCOUNTS)
  );
  const [userSession, setUserSession] = useState<UserSession>(() =>
    readStorage<UserSession>(STORAGE_KEYS.session, EMPTY_SESSION)
  );

  const [gpsState, setGpsState] = useState<GpsUiState>({ status: 'idle' });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilters, setSearchFilters] = useState<SearchFilterState>({
    underBudget15: false,
    selectedType: 'Semua',
    selectedFacility: 'Semua',
    onlyFavorites: false,
    sortByNearest: false,
  });
  const [pendingRentKosId, setPendingRentKosId] = useState<number | null>(null);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.kosList, kosList);
  }, [kosList]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.roomUnits, roomUnits);
  }, [roomUnits]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.applications, applications);
  }, [applications]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.invoices, invoices);
  }, [invoices]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.notifications, notifications);
  }, [notifications]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.accounts, accounts);
  }, [accounts]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.session, userSession);
  }, [userSession]);

  const applyCoordinatesToKos = useCallback((coords: UserCoordinates) => {
    setKosList((prev) =>
      prev.map((kos) => ({
        ...kos,
        distanceMeters: calculateDistanceMeters(
          coords.latitude,
          coords.longitude,
          kos.latitude,
          kos.longitude
        ),
      }))
    );
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setGpsState({
      status: 'ready',
      coordinates: coords,
      updatedAtLabel: `Diperbarui ${hh}:${mm}`,
    });
  }, []);

  const refreshUserLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsState({
        status: 'unavailable',
        message: 'Browser tidak mendukung layanan lokasi GPS.',
      });
      return;
    }
    setGpsState({ status: 'loading' });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        applyCoordinatesToKos({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setGpsState({ status: 'denied', isPermanent: true });
        } else {
          setGpsState({
            status: 'unavailable',
            message: 'Sinyal lokasi tidak tersedia saat ini.',
          });
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, [applyCoordinatesToKos]);

  const useCampusMockLocation = useCallback(() => {
    // Bundaran UGM, Sleman, Yogyakarta
    applyCoordinatesToKos({ latitude: -7.7707, longitude: 110.3778 });
  }, [applyCoordinatesToKos]);

  const enterAsGuestTenant = useCallback(() => {
    setUserSession({
      ...EMPTY_SESSION,
      isLoggedIn: false,
      isGuest: true,
      userId: 'guest',
      fullName: 'Tamu Kostelle',
      role: 'TENANT',
    });
  }, []);

  const signInWithRole = useCallback(
    (email: string, password: string, role: UserRole): ActionResult => {
      const normalizedEmail = email.trim().toLowerCase();
      const account = accounts[normalizedEmail];
      if (!account) {
        return { ok: false, message: 'Email belum terdaftar. Silakan daftar akun baru.' };
      }
      if ((account.password || '') !== password) {
        return { ok: false, message: 'Kata sandi salah. Silakan periksa kembali.' };
      }
      if (account.role !== role) {
        const expectedLabel = account.role === 'OWNER' ? 'Pemilik Kos' : 'Pencari Kos';
        return {
          ok: false,
          message: `Akun ini terdaftar sebagai ${expectedLabel}. Gunakan tab ${expectedLabel} untuk masuk.`,
        };
      }
      setUserSession({
        isLoggedIn: true,
        isGuest: false,
        userId: normalizedEmail,
        fullName: account.fullName,
        email: account.email,
        phoneNumber: account.phoneNumber,
        address: account.address,
        occupationOrBusiness: account.occupationOrBusiness,
        emergencyOrBankInfo: account.emergencyOrBankInfo,
        bio: account.bio,
        profileImageUri: account.profileImageUri,
        role: account.role,
      });
      return { ok: true };
    },
    [accounts]
  );

  const registerWithRole = useCallback(
    (
      fullName: string,
      email: string,
      password: string,
      role: UserRole,
      phoneNumber = ''
    ): ActionResult => {
      const normalizedEmail = email.trim().toLowerCase();
      if (accounts[normalizedEmail]) {
        return { ok: false, message: 'Email ini sudah terdaftar. Silakan masuk.' };
      }
      const cleanName = fullName.trim();
      const newAccount: RegisteredAccount = {
        email: normalizedEmail,
        password,
        fullName: cleanName,
        role,
        phoneNumber: phoneNumber.trim(),
        address: role === 'OWNER' ? 'Sleman, Yogyakarta' : '',
        occupationOrBusiness: role === 'OWNER' ? `${cleanName} Properti` : '',
        emergencyOrBankInfo: '',
        bio: '',
        profileImageUri: '',
      };
      setAccounts((prev) => ({ ...prev, [normalizedEmail]: newAccount }));
      setUserSession({
        isLoggedIn: true,
        isGuest: false,
        userId: normalizedEmail,
        fullName: newAccount.fullName,
        email: newAccount.email,
        phoneNumber: newAccount.phoneNumber,
        address: newAccount.address,
        occupationOrBusiness: newAccount.occupationOrBusiness,
        emergencyOrBankInfo: newAccount.emergencyOrBankInfo,
        bio: newAccount.bio,
        profileImageUri: newAccount.profileImageUri,
        role: newAccount.role,
      });
      return { ok: true };
    },
    [accounts]
  );

  const resetPasswordDirect = useCallback(
    (email: string, newPassword: string): ActionResult => {
      const normalizedEmail = email.trim().toLowerCase();
      const existing = accounts[normalizedEmail];
      if (!existing) {
        return { ok: false, message: 'Email tidak ditemukan dalam sistem.' };
      }
      setAccounts((prev) => ({
        ...prev,
        [normalizedEmail]: { ...existing, password: newPassword },
      }));
      return { ok: true, message: 'Kata sandi berhasil diperbarui. Silakan masuk.' };
    },
    [accounts]
  );

  const signOut = useCallback(() => {
    setUserSession(EMPTY_SESSION);
    setPendingRentKosId(null);
  }, []);

  const updateProfile = useCallback(
    (updates: Partial<UserSession>): ActionResult => {
      if (!userSession.isLoggedIn || !userSession.email) {
        return { ok: false, message: 'Masuk terlebih dahulu untuk mengubah profil.' };
      }
      const nextSession: UserSession = {
        ...userSession,
        ...updates,
        fullName: (updates.fullName ?? userSession.fullName).trim(),
      };
      setUserSession(nextSession);
      const emailKey = userSession.email.toLowerCase();
      setAccounts((prev) => {
        const existing = prev[emailKey];
        if (!existing) return prev;
        return {
          ...prev,
          [emailKey]: {
            ...existing,
            fullName: nextSession.fullName,
            phoneNumber: nextSession.phoneNumber,
            address: nextSession.address,
            occupationOrBusiness: nextSession.occupationOrBusiness,
            emergencyOrBankInfo: nextSession.emergencyOrBankInfo,
            bio: nextSession.bio,
            profileImageUri: nextSession.profileImageUri,
          },
        };
      });
      return { ok: true, message: 'Profil berhasil diperbarui.' };
    },
    [userSession]
  );

  const toggleFavorite = useCallback((kosId: number) => {
    setKosList((prev) =>
      prev.map((k) => (k.id === kosId ? { ...k, isFavorite: !k.isFavorite } : k))
    );
  }, []);

  const getKosById = useCallback(
    (kosId: number) => kosList.find((k) => k.id === kosId),
    [kosList]
  );

  const hasPendingApplicationForCurrentUser = useMemo(() => {
    if (!userSession.email) return false;
    const targetEmail = userSession.email.trim().toLowerCase();
    return applications.some(
      (app) => app.email.trim().toLowerCase() === targetEmail && isPendingApplicationStatus(app.status)
    );
  }, [applications, userSession.email]);

  const submitApplication = useCallback(
    (kosId: number, form: ApplicationForm): ActionResult & { applicationId?: string } => {
      const targetEmail = form.email.trim().toLowerCase();
      const alreadyPending = applications.some(
        (app) =>
          app.email.trim().toLowerCase() === targetEmail &&
          isPendingApplicationStatus(app.status)
      );
      if (alreadyPending) {
        return {
          ok: false,
          message: 'Anda masih memiliki pengajuan sewa yang menunggu persetujuan pemilik kos.',
        };
      }

      const kos = kosList.find((k) => k.id === kosId);
      if (!kos) {
        return { ok: false, message: 'Properti kos tidak ditemukan.' };
      }
      if (kos.availableRooms <= 0) {
        return { ok: false, message: 'Maaf, seluruh kamar di kos ini sedang penuh.' };
      }

      const freeRoom = roomUnits.find(
        (r) => r.kosId === kosId && !r.isDeleted && !r.isOccupied
      );
      const roomNumber = freeRoom ? freeRoom.roomNumber : `${kosPrefix(kosId)}-01`;
      const appId = `APP-${new Date().getFullYear()}-${shortUniqueSuffix().slice(0, 4)}`;

      const newApp: RentalApplication = {
        id: appId,
        kosId: kos.id,
        kosName: kos.name,
        roomNumber,
        monthlyPrice: kos.priceInt,
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        email: targetEmail,
        rentalDuration: form.rentalDuration,
        startDate: form.startDate,
        startDateIso: form.startDateIso,
        notes: form.notes.trim(),
        status: 'Pending',
        invoiceId: '',
        submittedAt: formatCurrentTimestamp(),
        ktpImageUri: form.ktpImageUri,
      };

      setApplications((prev) => [newApp, ...prev]);

      const notif: NotificationItem = {
        id: `NOTIF-${appId}`,
        title: `Pengajuan sewa ${kos.name} terkirim`,
        description: `Kamar ${roomNumber} · Durasi ${form.rentalDuration} menunggu konfirmasi pemilik kos.`,
        timestamp: formatCurrentTimestamp(),
        type: 'STATUS',
        statusBadge: 'Menunggu ACC',
        isPaid: false,
        recipientEmail: targetEmail,
      };
      setNotifications((prev) => [notif, ...prev]);

      return { ok: true, applicationId: appId, message: 'Pengajuan sewa berhasil dikirim.' };
    },
    [applications, kosList, roomUnits]
  );

  const cancelPendingApplicationByTenant = useCallback(
    (applicationId: string): ActionResult => {
      const target = applications.find((a) => a.id === applicationId);
      if (!target) {
        return { ok: false, message: 'Pengajuan tidak ditemukan.' };
      }
      if (!isPendingApplicationStatus(target.status)) {
        return { ok: false, message: 'Hanya pengajuan berstatus Pending yang dapat dibatalkan.' };
      }
      setApplications((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, status: 'Dibatalkan' } : a))
      );
      const notif: NotificationItem = {
        id: `NOTIF-CANCEL-${applicationId}-${shortUniqueSuffix().slice(0, 3)}`,
        title: `Pengajuan ${target.kosName} dibatalkan`,
        description: `Pengajuan kamar ${target.roomNumber} telah Anda batalkan.`,
        timestamp: formatCurrentTimestamp(),
        type: 'STATUS',
        statusBadge: 'Dibatalkan',
        isPaid: false,
        recipientEmail: target.email,
      };
      setNotifications((prev) => [notif, ...prev]);
      return { ok: true, message: 'Pengajuan sewa berhasil dibatalkan.' };
    },
    [applications]
  );

  const approveApplication = useCallback(
    (applicationId: string): ActionResult => {
      const target = applications.find((a) => a.id === applicationId);
      if (!target) return { ok: false, message: 'Pengajuan tidak ditemukan.' };
      if (!isPendingApplicationStatus(target.status)) {
        return { ok: false, message: 'Pengajuan ini sudah diproses sebelumnya.' };
      }

      const kos = kosList.find((k) => k.id === target.kosId);
      if (!kos) return { ok: false, message: 'Properti kos sudah tidak tersedia.' };

      const activeRooms = roomUnits.filter((r) => r.kosId === kos.id && !r.isDeleted);
      let assignedRoom = activeRooms.find(
        (r) => r.roomNumber === target.roomNumber && !r.isOccupied
      );
      if (!assignedRoom) {
        assignedRoom = activeRooms.find((r) => !r.isOccupied);
      }
      if (!assignedRoom) {
        return { ok: false, message: 'Tidak ada kamar kosong tersisa untuk properti ini.' };
      }

      const updatedRoomUnits = roomUnits.map((r) =>
        r.uuid === assignedRoom!.uuid
          ? {
              ...r,
              isOccupied: true,
              tenantName: target.fullName,
              updatedAt: Date.now(),
            }
          : r
      );

      const durationMonths = parseDurationMonths(target.rentalDuration);
      const startObj = parseIsoDateOrToday(target.startDateIso);
      const monthlyTotal = getKosTotalWithLaundry(kos);

      const generatedInvoices: Invoice[] = Array.from({ length: durationMonths }, (_, idx) => {
        const monthIndex = idx + 1;
        const dueObj = addMonthsToDate(startObj, idx);
        const cleanRoom = assignedRoom!.roomNumber.replace(/[^A-Z0-9]/gi, '');
        const invId = `INV-${formatInvoiceYearMonth(dueObj)}-${cleanRoom}${
          durationMonths > 1 ? `-B${monthIndex}` : ''
        }-${shortUniqueSuffix().slice(0, 3)}`;
        const vaSuffix = String(1000 + ((kos.id * 137 + monthIndex * 29) % 8999));

        return {
          invoiceId: invId,
          kosName: kos.name,
          roomNumber: assignedRoom!.roomNumber,
          period: `Bulan ${monthIndex}/${durationMonths} · ${formatShortMonthYear(dueObj)}`,
          dueDate: formatShortDate(dueObj),
          rentAmount: kos.priceInt,
          electricityFee: kos.electricityFee,
          waterFee: kos.waterFee,
          laundryFee: kos.laundryFee,
          totalAmount: monthlyTotal,
          status: 'Belum dibayar',
          vaNumber: `8808 0123 4567 ${vaSuffix}`,
          kosId: kos.id,
          tenantName: target.fullName,
          tenantEmail: target.email,
          applicationId: target.id,
          monthIndex,
          durationMonths,
          dueDateEpochDay: dateToEpochDay(dueObj),
          paymentProofUri: '',
        };
      });

      const firstInvoice = generatedInvoices[0];

      setRoomUnits(updatedRoomUnits);
      setKosList((prev) => reconcileKosWithRooms(prev, updatedRoomUnits));
      setInvoices((prev) => [...generatedInvoices, ...prev]);
      setApplications((prev) =>
        prev.map((a) =>
          a.id === target.id
            ? {
                ...a,
                status: 'Disetujui',
                roomNumber: assignedRoom!.roomNumber,
                invoiceId: firstInvoice.invoiceId,
              }
            : a
        )
      );

      const notif: NotificationItem = {
        id: `NOTIF-ACC-${target.id}`,
        title: `Pengajuan ${kos.name} disetujui`,
        description: `Kamar ${assignedRoom.roomNumber} siap ditempati. ${durationMonths} tagihan bulanan diterbitkan (${firstInvoice.invoiceId}).`,
        timestamp: formatCurrentTimestamp(),
        type: 'BILL',
        statusBadge: 'Belum Bayar',
        isPaid: false,
        recipientEmail: target.email,
      };
      setNotifications((prev) => [notif, ...prev]);

      return {
        ok: true,
        message: `Pengajuan ${target.fullName} disetujui & ${durationMonths} tagihan diterbitkan.`,
      };
    },
    [applications, kosList, roomUnits]
  );

  const rejectApplication = useCallback(
    (applicationId: string): ActionResult => {
      const target = applications.find((a) => a.id === applicationId);
      if (!target) return { ok: false, message: 'Pengajuan tidak ditemukan.' };
      if (!isPendingApplicationStatus(target.status)) {
        return { ok: false, message: 'Pengajuan sudah diproses sebelumnya.' };
      }

      setApplications((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, status: 'Ditolak' } : a))
      );

      const notif: NotificationItem = {
        id: `NOTIF-REJECT-${target.id}`,
        title: `Pengajuan ${target.kosName} ditolak`,
        description: `Mohon maaf, pengajuan kamar ${target.roomNumber} belum dapat disetujui.`,
        timestamp: formatCurrentTimestamp(),
        type: 'STATUS',
        statusBadge: 'Ditolak',
        isPaid: false,
        recipientEmail: target.email,
      };
      setNotifications((prev) => [notif, ...prev]);

      return { ok: true, message: `Pengajuan ${target.fullName} telah ditolak.` };
    },
    [applications]
  );

  const updateRoomOccupant = useCallback(
    (uuid: string, isOccupied: boolean, tenantName: string): ActionResult => {
      const targetUnit = roomUnits.find((r) => r.uuid === uuid && !r.isDeleted);
      if (!targetUnit) return { ok: false, message: 'Unit kamar tidak ditemukan.' };

      const cleanTenant = isOccupied ? tenantName.trim() || `Penghuni ${targetUnit.roomNumber}` : '';
      const updatedRooms = roomUnits.map((r) =>
        r.uuid === uuid
          ? { ...r, isOccupied, tenantName: cleanTenant, updatedAt: Date.now() }
          : r
      );

      setRoomUnits(updatedRooms);
      setKosList((prev) => reconcileKosWithRooms(prev, updatedRooms));

      if (targetUnit.isOccupied && !isOccupied) {
        const affectedEmails = new Set<string>();
        setApplications((prev) =>
          prev.map((app) => {
            if (
              app.kosId === targetUnit.kosId &&
              app.roomNumber === targetUnit.roomNumber &&
              app.status === 'Disetujui'
            ) {
              if (app.email) affectedEmails.add(app.email);
              return { ...app, status: 'Dibatalkan' };
            }
            return app;
          })
        );
        setInvoices((prev) =>
          prev.map((inv) => {
            if (
              inv.kosId === targetUnit.kosId &&
              inv.roomNumber === targetUnit.roomNumber &&
              (inv.status === 'Belum dibayar' || inv.status === 'Menunggu Verifikasi')
            ) {
              if (inv.tenantEmail) affectedEmails.add(inv.tenantEmail);
              return { ...inv, status: 'Dibatalkan' };
            }
            return inv;
          })
        );

        const kosName =
          kosList.find((k) => k.id === targetUnit.kosId)?.name || `Kos #${targetUnit.kosId}`;
        if (affectedEmails.size > 0) {
          const newNotifs: NotificationItem[] = Array.from(affectedEmails).map((email) => ({
            id: `NOTIF-VACATE-${targetUnit.uuid}-${shortUniqueSuffix().slice(0, 4)}`,
            title: `Status hunian ${kosName} berakhir`,
            description: `Kamar ${targetUnit.roomNumber} dikosongkan oleh pengelola. Tagihan yang belum lunas otomatis dibatalkan.`,
            timestamp: formatCurrentTimestamp(),
            type: 'STATUS',
            statusBadge: 'Dibatalkan',
            isPaid: false,
            recipientEmail: email,
          }));
          setNotifications((prev) => [...newNotifs, ...prev]);
        }
      }

      return {
        ok: true,
        message: isOccupied
          ? `Kamar ${targetUnit.roomNumber} ditandai terisi oleh ${cleanTenant}.`
          : `Kamar ${targetUnit.roomNumber} berhasil dikosongkan.`,
      };
    },
    [kosList, roomUnits]
  );

  const addOrUpdateKos = useCallback(
    (payload: KosFormPayload): ActionResult => {
      const cleanName = payload.name.trim();
      const cleanAddress = payload.address.trim();
      if (!cleanName || !cleanAddress) {
        return { ok: false, message: 'Nama kos dan alamat wajib diisi.' };
      }

      const safeTotal = Math.max(1, payload.totalRooms);
      const safeAvail = Math.min(safeTotal, Math.max(0, payload.availableRooms));

      if (payload.id) {
        // Update existing Kos & reconcile room count
        const existingRooms = roomUnits.filter((r) => r.kosId === payload.id && !r.isDeleted);
        let nextRooms = [...roomUnits];
        const prefix = kosPrefix(payload.id);

        if (safeTotal > existingRooms.length) {
          const toAdd = safeTotal - existingRooms.length;
          for (let i = 1; i <= toAdd; i++) {
            const num = existingRooms.length + i;
            const roomNum = `${prefix}-${String(num).padStart(2, '0')}`;
            nextRooms.push({
              uuid: `room-${payload.id}-${roomNum}-${shortUniqueSuffix().slice(0, 3)}`,
              kosId: payload.id,
              roomNumber: roomNum,
              isOccupied: false,
              tenantName: '',
              updatedAt: Date.now(),
              isDeleted: false,
            });
          }
        } else if (safeTotal < existingRooms.length) {
          // Soft-delete excess unoccupied rooms first, then trailing rooms
          let toRemove = existingRooms.length - safeTotal;
          const removableIds = new Set<string>();
          [...existingRooms]
            .reverse()
            .filter((r) => !r.isOccupied)
            .forEach((r) => {
              if (toRemove > 0) {
                removableIds.add(r.uuid);
                toRemove--;
              }
            });
          if (toRemove > 0) {
            [...existingRooms].reverse().forEach((r) => {
              if (toRemove > 0 && !removableIds.has(r.uuid)) {
                removableIds.add(r.uuid);
                toRemove--;
              }
            });
          }
          nextRooms = nextRooms.map((r) =>
            removableIds.has(r.uuid) ? { ...r, isDeleted: true, updatedAt: Date.now() } : r
          );
        }

        const updatedKosList = kosList.map((k) =>
          k.id === payload.id
            ? {
                ...k,
                name: cleanName,
                address: cleanAddress,
                roomType: payload.roomType,
                priceInt: payload.priceInt,
                price: `${formatRupiah(payload.priceInt)} /bulan`,
                electricityFee: payload.electricityFee,
                waterFee: payload.waterFee,
                laundryFee: payload.laundryFee,
                distanceToCampus: payload.distanceToCampus.trim() || k.distanceToCampus,
                facilities: payload.facilities,
                latitude: payload.latitude,
                longitude: payload.longitude,
                imageUri: payload.imageUri,
                imageRes: payload.imageRes ?? k.imageRes,
              }
            : k
        );

        setRoomUnits(nextRooms);
        setKosList(reconcileKosWithRooms(updatedKosList, nextRooms));
        return { ok: true, message: `${cleanName} berhasil diperbarui.` };
      }

      // Create new Kos
      const nextId = kosList.reduce((max, k) => Math.max(max, k.id), 4) + 1;
      const prefix = kosPrefix(nextId);
      const targetOccupied = safeTotal - safeAvail;
      const newRooms: RoomUnit[] = Array.from({ length: safeTotal }, (_, idx) => {
        const roomNum = `${prefix}-${String(idx + 1).padStart(2, '0')}`;
        const occ = idx < targetOccupied;
        return {
          uuid: `room-${nextId}-${roomNum}-${shortUniqueSuffix().slice(0, 3)}`,
          kosId: nextId,
          roomNumber: roomNum,
          isOccupied: occ,
          tenantName: occ ? `Penghuni ${roomNum}` : '',
          updatedAt: Date.now(),
          isDeleted: false,
        };
      });

      const newKos: Kos = {
        id: nextId,
        name: cleanName,
        category: `${payload.roomType} · ${safeAvail} kamar`,
        address: cleanAddress,
        price: `${formatRupiah(payload.priceInt)} /bulan`,
        rating: 4.8,
        reviewCount: 1,
        distanceToCampus: payload.distanceToCampus.trim() || '1,0 km ke kampus',
        facilities: payload.facilities,
        imageRes: payload.imageRes || `kos${((nextId - 1) % 4) + 1}`,
        imageUri: payload.imageUri,
        priceInt: payload.priceInt,
        electricityFee: payload.electricityFee,
        waterFee: payload.waterFee,
        laundryFee: payload.laundryFee,
        availableRooms: safeAvail,
        totalRooms: safeTotal,
        roomType: payload.roomType,
        distanceMeters: 1000,
        latitude: payload.latitude,
        longitude: payload.longitude,
        isFavorite: false,
      };

      const nextRoomsAll = [...roomUnits, ...newRooms];
      const nextKosAll = reconcileKosWithRooms([newKos, ...kosList], nextRoomsAll);
      setRoomUnits(nextRoomsAll);
      setKosList(nextKosAll);
      return { ok: true, message: `${cleanName} berhasil ditambahkan.` };
    },
    [kosList, roomUnits]
  );

  const deleteKos = useCallback(
    (kosId: number): ActionResult => {
      const target = kosList.find((k) => k.id === kosId);
      if (!target) return { ok: false, message: 'Properti tidak ditemukan.' };

      setKosList((prev) => prev.filter((k) => k.id !== kosId));
      setRoomUnits((prev) =>
        prev.map((r) => (r.kosId === kosId ? { ...r, isDeleted: true, updatedAt: Date.now() } : r))
      );
      setApplications((prev) =>
        prev.map((a) =>
          a.kosId === kosId && (isPendingApplicationStatus(a.status) || a.status === 'Disetujui')
            ? { ...a, status: 'Dibatalkan' }
            : a
        )
      );
      setInvoices((prev) =>
        prev.map((inv) =>
          inv.kosId === kosId &&
          (inv.status === 'Belum dibayar' || inv.status === 'Menunggu Verifikasi')
            ? { ...inv, status: 'Dibatalkan' }
            : inv
        )
      );

      return { ok: true, message: `${target.name} berhasil dihapus.` };
    },
    [kosList]
  );

  const submitInvoicePayment = useCallback(
    (invoiceId: string, proofUri: string, methodName: string): ActionResult => {
      const inv = invoices.find((i) => i.invoiceId === invoiceId);
      if (!inv) return { ok: false, message: 'Tagihan tidak ditemukan.' };
      if (inv.status === 'Lunas') {
        return { ok: false, message: 'Tagihan ini sudah berstatus Lunas.' };
      }

      setInvoices((prev) =>
        prev.map((i) =>
          i.invoiceId === invoiceId
            ? {
                ...i,
                status: 'Menunggu Verifikasi',
                paymentProofUri: proofUri || i.paymentProofUri,
              }
            : i
        )
      );

      const notif: NotificationItem = {
        id: `NOTIF-PAY-${invoiceId}-${shortUniqueSuffix().slice(0, 3)}`,
        title: `Pembayaran ${inv.invoiceId} dikirim`,
        description: `${formatRupiah(inv.totalAmount)} via ${methodName} sedang menunggu verifikasi pemilik kos.`,
        timestamp: formatCurrentTimestamp(),
        type: 'PAYMENT',
        statusBadge: 'Menunggu Verifikasi',
        isPaid: false,
        recipientEmail: inv.tenantEmail,
      };
      setNotifications((prev) => [notif, ...prev]);

      return {
        ok: true,
        message: 'Konfirmasi pembayaran terkirim dan menunggu verifikasi pemilik kos.',
      };
    },
    [invoices]
  );

  const verifyInvoicePaidByOwner = useCallback(
    (invoiceId: string): ActionResult => {
      const inv = invoices.find((i) => i.invoiceId === invoiceId);
      if (!inv) return { ok: false, message: 'Tagihan tidak ditemukan.' };

      setInvoices((prev) =>
        prev.map((i) => (i.invoiceId === invoiceId ? { ...i, status: 'Lunas' } : i))
      );

      const notif: NotificationItem = {
        id: `NOTIF-LUNAS-${invoiceId}`,
        title: `Pembayaran ${inv.period} lunas`,
        description: `${inv.invoiceId} · ${formatRupiah(inv.totalAmount)} telah diverifikasi oleh pemilik kos.`,
        timestamp: formatCurrentTimestamp(),
        type: 'PAYMENT',
        statusBadge: 'Lunas',
        isPaid: true,
        recipientEmail: inv.tenantEmail,
      };
      setNotifications((prev) => [notif, ...prev]);

      return { ok: true, message: `Tagihan ${invoiceId} berhasil dikonfirmasi Lunas.` };
    },
    [invoices]
  );

  const createOwnerInvoice = useCallback(
    (payload: CreateOwnerInvoicePayload): ActionResult => {
      const kos = kosList.find((k) => k.id === payload.kosId);
      if (!kos) return { ok: false, message: 'Properti kos tidak ditemukan.' };
      if (!payload.tenantName.trim() || !payload.roomNumber.trim()) {
        return { ok: false, message: 'Nama penghuni dan nomor kamar wajib diisi.' };
      }

      const dueDateObj = payload.dueDateIso
        ? parseIsoDateOrToday(payload.dueDateIso)
        : new Date();
      const totalAmount =
        payload.rentAmount + payload.electricityFee + payload.waterFee + payload.laundryFee;
      const cleanRoom = payload.roomNumber.replace(/[^A-Z0-9]/gi, '');
      const invId = `INV-${formatInvoiceYearMonth(dueDateObj)}-${cleanRoom}-${shortUniqueSuffix().slice(0, 3)}`;

      const newInvoice: Invoice = {
        invoiceId: invId,
        kosName: kos.name,
        roomNumber: payload.roomNumber.trim(),
        period: payload.period.trim() || formatShortMonthYear(dueDateObj),
        dueDate: payload.dueDate.trim() || formatShortDate(dueDateObj),
        rentAmount: payload.rentAmount,
        electricityFee: payload.electricityFee,
        waterFee: payload.waterFee,
        laundryFee: payload.laundryFee,
        totalAmount,
        status: 'Belum dibayar',
        vaNumber: `8808 0123 4567 ${String(1000 + Math.floor(Math.random() * 8999))}`,
        kosId: kos.id,
        tenantName: payload.tenantName.trim(),
        tenantEmail: payload.tenantEmail.trim().toLowerCase(),
        applicationId: '',
        monthIndex: 1,
        durationMonths: 1,
        dueDateEpochDay: dateToEpochDay(dueDateObj),
        paymentProofUri: '',
      };

      setInvoices((prev) => [newInvoice, ...prev]);

      if (newInvoice.tenantEmail) {
        const notif: NotificationItem = {
          id: `NOTIF-NEWINV-${invId}`,
          title: `Tagihan baru ${newInvoice.period}`,
          description: `${invId} · ${formatRupiah(totalAmount)} jatuh tempo ${newInvoice.dueDate}.`,
          timestamp: formatCurrentTimestamp(),
          type: 'BILL',
          statusBadge: 'Belum Bayar',
          isPaid: false,
          recipientEmail: newInvoice.tenantEmail,
        };
        setNotifications((prev) => [notif, ...prev]);
      }

      return { ok: true, message: `Tagihan ${invId} berhasil diterbitkan.` };
    },
    [kosList]
  );

  const value: KostellaContextValue = {
    kosList,
    roomUnits,
    applications,
    invoices,
    notifications,
    userSession,
    gpsState,
    searchQuery,
    setSearchQuery,
    searchFilters,
    setSearchFilters,
    pendingRentKosId,
    setPendingRentKosId,
    enterAsGuestTenant,
    signInWithRole,
    registerWithRole,
    resetPasswordDirect,
    signOut,
    updateProfile,
    refreshUserLocation,
    useCampusMockLocation,
    toggleFavorite,
    getKosById,
    hasPendingApplicationForCurrentUser,
    submitApplication,
    cancelPendingApplicationByTenant,
    submitInvoicePayment,
    approveApplication,
    rejectApplication,
    updateRoomOccupant,
    addOrUpdateKos,
    deleteKos,
    createOwnerInvoice,
    verifyInvoicePaidByOwner,
  };

  return <KostellaContext.Provider value={value}>{children}</KostellaContext.Provider>;
};

export function useKostella(): KostellaContextValue {
  const ctx = useContext(KostellaContext);
  if (!ctx) {
    throw new Error('useKostella must be used within a KostellaProvider');
  }
  return ctx;
}
