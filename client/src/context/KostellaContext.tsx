import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ApplicationForm,
  GpsUiState,
  Invoice,
  Kos,
  NotificationItem,
  RentalApplication,
  RoomUnit,
  SearchFilterState,
  UserCoordinates,
  UserRole,
  UserSession,
} from '../types/kostelle';
import { calculateDistanceMeters } from '../utils/location';

const SESSION_STORAGE_KEY = 'kostelle_v1_session';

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

function readSession(): UserSession {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return EMPTY_SESSION;
    return JSON.parse(raw) as UserSession;
  } catch {
    return EMPTY_SESSION;
  }
}

function writeSession(session: UserSession): void {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });
  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid server response (${res.status})`);
  }
  if (!res.ok && (!data || typeof data !== 'object' || !('ok' in data))) {
    throw new Error(`Request failed (${res.status})`);
  }
  return data as T;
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
  signInWithRole: (email: string, password: string, role: UserRole) => Promise<ActionResult>;
  registerWithRole: (
    fullName: string,
    email: string,
    password: string,
    role: UserRole,
    phoneNumber?: string
  ) => Promise<ActionResult>;
  resetPasswordDirect: (email: string, newPassword: string) => Promise<ActionResult>;
  signOut: () => void;
  updateProfile: (updates: Partial<UserSession>) => Promise<ActionResult>;

  // Discovery & Location Reference (no browser permission prompts)
  refreshUserLocation: () => void;
  useCampusMockLocation: () => void;
  toggleFavorite: (kosId: number) => Promise<void>;
  getKosById: (kosId: number) => Kos | undefined;

  // Tenant Rental & Billing
  hasPendingApplicationForCurrentUser: boolean;
  submitApplication: (
    kosId: number,
    form: ApplicationForm
  ) => Promise<ActionResult & { applicationId?: string }>;
  cancelPendingApplicationByTenant: (applicationId: string) => Promise<ActionResult>;
  submitInvoicePayment: (
    invoiceId: string,
    proofUri: string,
    methodName: string
  ) => Promise<ActionResult>;

  // Owner Management
  approveApplication: (applicationId: string) => Promise<ActionResult>;
  rejectApplication: (applicationId: string) => Promise<ActionResult>;
  updateRoomOccupant: (
    uuid: string,
    isOccupied: boolean,
    tenantName: string
  ) => Promise<ActionResult>;
  addOrUpdateKos: (payload: KosFormPayload) => Promise<ActionResult>;
  deleteKos: (kosId: number) => Promise<ActionResult>;
  createOwnerInvoice: (payload: CreateOwnerInvoicePayload) => Promise<ActionResult>;
  verifyInvoicePaidByOwner: (invoiceId: string) => Promise<ActionResult>;
}

const KostellaContext = createContext<KostellaContextValue | undefined>(undefined);

export const KostellaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [kosList, setKosList] = useState<Kos[]>([]);
  const [roomUnits, setRoomUnits] = useState<RoomUnit[]>([]);
  const [applications, setApplications] = useState<RentalApplication[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [userSession, setUserSession] = useState<UserSession>(() => readSession());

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
    let active = true;
    apiRequest<{
      kosList: Kos[];
      roomUnits: RoomUnit[];
      applications: RentalApplication[];
      invoices: Invoice[];
      notifications: NotificationItem[];
    }>('/api/bootstrap')
      .then((data) => {
        if (!active) return;
        setKosList(data.kosList || []);
        setRoomUnits(data.roomUnits || []);
        setApplications(data.applications || []);
        setInvoices(data.invoices || []);
        setNotifications(data.notifications || []);
      })
      .catch((err) => {
        console.error('Gagal memuat data awal dari server:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    writeSession(userSession);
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
      updatedAtLabel: `Titik Kampus UGM · ${hh}:${mm}`,
    });
  }, []);

  const useCampusMockLocation = useCallback(() => {
    // Bundaran UGM, Sleman, Yogyakarta (no browser geolocation permission required)
    applyCoordinatesToKos({ latitude: -7.7707, longitude: 110.3778 });
  }, [applyCoordinatesToKos]);

  const refreshUserLocation = useCallback(() => {
    useCampusMockLocation();
  }, [useCampusMockLocation]);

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
    async (email: string, password: string, role: UserRole): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{
          ok: boolean;
          message?: string;
          userSession?: UserSession;
        }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password, role }),
        });
        if (!res.ok || !res.userSession) {
          return { ok: false, message: res.message || 'Gagal masuk.' };
        }
        setUserSession(res.userSession);
        return { ok: true };
      } catch {
        return { ok: false, message: 'Gagal terhubung ke server.' };
      }
    },
    []
  );

  const registerWithRole = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      role: UserRole,
      phoneNumber = ''
    ): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{
          ok: boolean;
          message?: string;
          userSession?: UserSession;
        }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ fullName, email, password, role, phoneNumber }),
        });
        if (!res.ok || !res.userSession) {
          return { ok: false, message: res.message || 'Gagal membuat akun.' };
        }
        setUserSession(res.userSession);
        return { ok: true };
      } catch {
        return { ok: false, message: 'Gagal terhubung ke server.' };
      }
    },
    []
  );

  const resetPasswordDirect = useCallback(
    async (email: string, newPassword: string): Promise<ActionResult> => {
      try {
        return await apiRequest<ActionResult>('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email, newPassword }),
        });
      } catch {
        return { ok: false, message: 'Gagal terhubung ke server.' };
      }
    },
    []
  );

  const signOut = useCallback(() => {
    setUserSession(EMPTY_SESSION);
    setPendingRentKosId(null);
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<UserSession>): Promise<ActionResult> => {
      if (!userSession.isLoggedIn || !userSession.email) {
        return { ok: false, message: 'Masuk terlebih dahulu untuk mengubah profil.' };
      }
      try {
        const res = await apiRequest<{
          ok: boolean;
          message?: string;
          userSession?: UserSession;
        }>('/api/auth/profile', {
          method: 'PUT',
          body: JSON.stringify({ email: userSession.email, updates }),
        });
        if (res.ok && res.userSession) {
          setUserSession(res.userSession);
        }
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Gagal memperbarui profil ke server.' };
      }
    },
    [userSession]
  );

  const toggleFavorite = useCallback(async (kosId: number) => {
    setKosList((prev) =>
      prev.map((k) => (k.id === kosId ? { ...k, isFavorite: !k.isFavorite } : k))
    );
    try {
      const res = await apiRequest<{ ok: boolean; kosList?: Kos[] }>(
        `/api/kos/${kosId}/favorite`,
        { method: 'PATCH' }
      );
      if (res.ok && res.kosList) {
        setKosList(res.kosList);
      }
    } catch {
      // Keep optimistic toggle if offline
    }
  }, []);

  const getKosById = useCallback(
    (kosId: number) => kosList.find((k) => k.id === kosId),
    [kosList]
  );

  const hasPendingApplicationForCurrentUser = useMemo(() => {
    if (!userSession.email) return false;
    const targetEmail = userSession.email.trim().toLowerCase();
    return applications.some(
      (app) =>
        app.email.trim().toLowerCase() === targetEmail &&
        ['pending', 'menunggu acc'].includes(app.status.trim().toLowerCase())
    );
  }, [applications, userSession.email]);

  const submitApplication = useCallback(
    async (
      kosId: number,
      form: ApplicationForm
    ): Promise<ActionResult & { applicationId?: string }> => {
      try {
        const res = await apiRequest<{
          ok: boolean;
          applicationId?: string;
          message?: string;
          applications?: RentalApplication[];
          notifications?: NotificationItem[];
        }>('/api/applications', {
          method: 'POST',
          body: JSON.stringify({ kosId, form }),
        });
        if (res.ok) {
          if (res.applications) setApplications(res.applications);
          if (res.notifications) setNotifications(res.notifications);
        }
        return {
          ok: res.ok,
          applicationId: res.applicationId,
          message: res.message,
        };
      } catch {
        return { ok: false, message: 'Gagal mengirim pengajuan ke server.' };
      }
    },
    []
  );

  const cancelPendingApplicationByTenant = useCallback(
    async (applicationId: string): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{
          ok: boolean;
          message?: string;
          applications?: RentalApplication[];
          notifications?: NotificationItem[];
        }>(`/api/applications/${encodeURIComponent(applicationId)}/cancel`, {
          method: 'POST',
        });
        if (res.ok) {
          if (res.applications) setApplications(res.applications);
          if (res.notifications) setNotifications(res.notifications);
        }
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Gagal membatalkan pengajuan.' };
      }
    },
    []
  );

  const approveApplication = useCallback(
    async (applicationId: string): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{
          ok: boolean;
          message?: string;
          kosList?: Kos[];
          roomUnits?: RoomUnit[];
          applications?: RentalApplication[];
          invoices?: Invoice[];
          notifications?: NotificationItem[];
        }>(`/api/applications/${encodeURIComponent(applicationId)}/approve`, {
          method: 'POST',
        });
        if (res.ok) {
          if (res.kosList) setKosList(res.kosList);
          if (res.roomUnits) setRoomUnits(res.roomUnits);
          if (res.applications) setApplications(res.applications);
          if (res.invoices) setInvoices(res.invoices);
          if (res.notifications) setNotifications(res.notifications);
        }
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Gagal menyetujui pengajuan.' };
      }
    },
    []
  );

  const rejectApplication = useCallback(
    async (applicationId: string): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{
          ok: boolean;
          message?: string;
          applications?: RentalApplication[];
          notifications?: NotificationItem[];
        }>(`/api/applications/${encodeURIComponent(applicationId)}/reject`, {
          method: 'POST',
        });
        if (res.ok) {
          if (res.applications) setApplications(res.applications);
          if (res.notifications) setNotifications(res.notifications);
        }
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Gagal menolak pengajuan.' };
      }
    },
    []
  );

  const updateRoomOccupant = useCallback(
    async (uuid: string, isOccupied: boolean, tenantName: string): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{
          ok: boolean;
          message?: string;
          kosList?: Kos[];
          roomUnits?: RoomUnit[];
          applications?: RentalApplication[];
          invoices?: Invoice[];
          notifications?: NotificationItem[];
        }>(`/api/rooms/${encodeURIComponent(uuid)}`, {
          method: 'PATCH',
          body: JSON.stringify({ isOccupied, tenantName }),
        });
        if (res.ok) {
          if (res.kosList) setKosList(res.kosList);
          if (res.roomUnits) setRoomUnits(res.roomUnits);
          if (res.applications) setApplications(res.applications);
          if (res.invoices) setInvoices(res.invoices);
          if (res.notifications) setNotifications(res.notifications);
        }
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Gagal memperbarui status kamar.' };
      }
    },
    []
  );

  const addOrUpdateKos = useCallback(async (payload: KosFormPayload): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{
        ok: boolean;
        message?: string;
        kosList?: Kos[];
        roomUnits?: RoomUnit[];
      }>('/api/kos', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        if (res.kosList) setKosList(res.kosList);
        if (res.roomUnits) setRoomUnits(res.roomUnits);
      }
      return { ok: res.ok, message: res.message };
    } catch {
      return { ok: false, message: 'Gagal menyimpan properti kos.' };
    }
  }, []);

  const deleteKos = useCallback(async (kosId: number): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{
        ok: boolean;
        message?: string;
        kosList?: Kos[];
        roomUnits?: RoomUnit[];
        applications?: RentalApplication[];
        invoices?: Invoice[];
      }>(`/api/kos/${kosId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        if (res.kosList) setKosList(res.kosList);
        if (res.roomUnits) setRoomUnits(res.roomUnits);
        if (res.applications) setApplications(res.applications);
        if (res.invoices) setInvoices(res.invoices);
      }
      return { ok: res.ok, message: res.message };
    } catch {
      return { ok: false, message: 'Gagal menghapus properti kos.' };
    }
  }, []);

  const submitInvoicePayment = useCallback(
    async (invoiceId: string, proofUri: string, methodName: string): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{
          ok: boolean;
          message?: string;
          invoices?: Invoice[];
          notifications?: NotificationItem[];
        }>(`/api/invoices/${encodeURIComponent(invoiceId)}/pay`, {
          method: 'POST',
          body: JSON.stringify({ proofUri, methodName }),
        });
        if (res.ok) {
          if (res.invoices) setInvoices(res.invoices);
          if (res.notifications) setNotifications(res.notifications);
        }
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Gagal mengirim pembayaran.' };
      }
    },
    []
  );

  const verifyInvoicePaidByOwner = useCallback(
    async (invoiceId: string): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{
          ok: boolean;
          message?: string;
          invoices?: Invoice[];
          notifications?: NotificationItem[];
        }>(`/api/invoices/${encodeURIComponent(invoiceId)}/verify`, {
          method: 'POST',
        });
        if (res.ok) {
          if (res.invoices) setInvoices(res.invoices);
          if (res.notifications) setNotifications(res.notifications);
        }
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Gagal memverifikasi pembayaran.' };
      }
    },
    []
  );

  const createOwnerInvoice = useCallback(
    async (payload: CreateOwnerInvoicePayload): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{
          ok: boolean;
          message?: string;
          invoices?: Invoice[];
          notifications?: NotificationItem[];
        }>('/api/invoices', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          if (res.invoices) setInvoices(res.invoices);
          if (res.notifications) setNotifications(res.notifications);
        }
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Gagal menerbitkan tagihan.' };
      }
    },
    []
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
