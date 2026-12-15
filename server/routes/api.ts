import { Router } from 'express';
import {
  getDbState,
  saveAccounts,
  saveApplications,
  saveInvoices,
  saveKosList,
  saveNotifications,
  saveRoomUnits,
} from '../store/jsonStore';
import {
  Invoice,
  Kos,
  NotificationItem,
  RegisteredAccount,
  RentalApplication,
  RoomUnit,
  UserRole,
  UserSession,
} from '../types';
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

function toUserSession(account: RegisteredAccount): UserSession {
  return {
    isLoggedIn: true,
    isGuest: false,
    userId: account.email.toLowerCase(),
    fullName: account.fullName,
    email: account.email,
    phoneNumber: account.phoneNumber,
    address: account.address,
    occupationOrBusiness: account.occupationOrBusiness,
    emergencyOrBankInfo: account.emergencyOrBankInfo,
    bio: account.bio,
    profileImageUri: account.profileImageUri,
    role: account.role,
  };
}

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true, storage: 'json' });
});

apiRouter.get('/bootstrap', (_req, res) => {
  const db = getDbState();
  res.json({
    kosList: db.kosList,
    roomUnits: db.roomUnits,
    applications: db.applications,
    invoices: db.invoices,
    notifications: db.notifications,
  });
});

// Auth & Profile routes
apiRouter.post('/auth/login', (req, res) => {
  const { email = '', password = '', role } = req.body as {
    email?: string;
    password?: string;
    role?: UserRole;
  };
  const normalizedEmail = email.trim().toLowerCase();
  const db = getDbState();
  const account = db.accounts[normalizedEmail];

  if (!account) {
    return res.status(401).json({
      ok: false,
      message: 'Email belum terdaftar. Silakan daftar akun baru.',
    });
  }
  if ((account.password || '') !== password) {
    return res.status(401).json({
      ok: false,
      message: 'Kata sandi salah. Silakan periksa kembali.',
    });
  }
  if (role && account.role !== role) {
    const expectedLabel = account.role === 'OWNER' ? 'Pemilik Kos' : 'Pencari Kos';
    return res.status(403).json({
      ok: false,
      message: `Akun ini terdaftar sebagai ${expectedLabel}. Gunakan tab ${expectedLabel} untuk masuk.`,
    });
  }

  return res.json({
    ok: true,
    userSession: toUserSession(account),
  });
});

apiRouter.post('/auth/register', (req, res) => {
  const {
    fullName = '',
    email = '',
    password = '',
    role = 'TENANT',
    phoneNumber = '',
  } = req.body as {
    fullName?: string;
    email?: string;
    password?: string;
    role?: UserRole;
    phoneNumber?: string;
  };

  const normalizedEmail = email.trim().toLowerCase();
  const db = getDbState();
  if (db.accounts[normalizedEmail]) {
    return res.status(409).json({
      ok: false,
      message: 'Email ini sudah terdaftar. Silakan masuk.',
    });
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

  saveAccounts({ ...db.accounts, [normalizedEmail]: newAccount });
  return res.status(201).json({
    ok: true,
    userSession: toUserSession(newAccount),
  });
});

apiRouter.post('/auth/reset-password', (req, res) => {
  const { email = '', newPassword = '' } = req.body as {
    email?: string;
    newPassword?: string;
  };
  const normalizedEmail = email.trim().toLowerCase();
  const db = getDbState();
  const existing = db.accounts[normalizedEmail];
  if (!existing) {
    return res.status(404).json({
      ok: false,
      message: 'Email tidak ditemukan dalam sistem.',
    });
  }

  saveAccounts({
    ...db.accounts,
    [normalizedEmail]: { ...existing, password: newPassword },
  });
  return res.json({
    ok: true,
    message: 'Kata sandi berhasil diperbarui. Silakan masuk.',
  });
});

apiRouter.put('/auth/profile', (req, res) => {
  const { email = '', updates = {} } = req.body as {
    email?: string;
    updates?: Partial<UserSession>;
  };
  const emailKey = email.trim().toLowerCase();
  const db = getDbState();
  const existing = db.accounts[emailKey];
  if (!emailKey || !existing) {
    return res.status(401).json({
      ok: false,
      message: 'Masuk terlebih dahulu untuk mengubah profil.',
    });
  }

  const updatedAccount: RegisteredAccount = {
    ...existing,
    fullName: (updates.fullName ?? existing.fullName).trim(),
    phoneNumber: updates.phoneNumber ?? existing.phoneNumber,
    address: updates.address ?? existing.address,
    occupationOrBusiness: updates.occupationOrBusiness ?? existing.occupationOrBusiness,
    emergencyOrBankInfo: updates.emergencyOrBankInfo ?? existing.emergencyOrBankInfo,
    bio: updates.bio ?? existing.bio,
    profileImageUri: updates.profileImageUri ?? existing.profileImageUri,
  };

  saveAccounts({
    ...db.accounts,
    [emailKey]: updatedAccount,
  });

  return res.json({
    ok: true,
    message: 'Profil berhasil diperbarui.',
    userSession: toUserSession(updatedAccount),
  });
});

// Kos & Rooms routes
apiRouter.post('/kos', (req, res) => {
  const payload = req.body as {
    id?: number;
    name: string;
    address: string;
    roomType: string;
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
  };

  const cleanName = (payload.name || '').trim();
  const cleanAddress = (payload.address || '').trim();
  if (!cleanName || !cleanAddress) {
    return res.status(400).json({ ok: false, message: 'Nama kos dan alamat wajib diisi.' });
  }

  const db = getDbState();
  const safeTotal = Math.max(1, Number(payload.totalRooms) || 1);
  const safeAvail = Math.min(safeTotal, Math.max(0, Number(payload.availableRooms) || 0));

  if (payload.id) {
    const existingRooms = db.roomUnits.filter((r) => r.kosId === payload.id && !r.isDeleted);
    let nextRooms = [...db.roomUnits];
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

    const updatedKosList = db.kosList.map((k) =>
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
            distanceToCampus: (payload.distanceToCampus || '').trim() || k.distanceToCampus,
            facilities: payload.facilities || [],
            latitude: payload.latitude,
            longitude: payload.longitude,
            imageUri: payload.imageUri,
            imageRes: payload.imageRes ?? k.imageRes,
          }
        : k
    );

    saveKosList(updatedKosList);
    const saved = saveRoomUnits(nextRooms);
    return res.json({
      ok: true,
      message: `${cleanName} berhasil diperbarui.`,
      kosList: saved.kosList,
      roomUnits: saved.roomUnits,
    });
  }

  const nextId = db.kosList.reduce((max, k) => Math.max(max, k.id), 4) + 1;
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
    distanceToCampus: (payload.distanceToCampus || '').trim() || '1,0 km ke kampus',
    facilities: payload.facilities || [],
    imageRes: payload.imageRes || `kos${((nextId - 1) % 4) + 1}`,
    imageUri: payload.imageUri || '',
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

  saveKosList([newKos, ...db.kosList]);
  const saved = saveRoomUnits([...db.roomUnits, ...newRooms]);
  return res.status(201).json({
    ok: true,
    message: `${cleanName} berhasil ditambahkan.`,
    kosList: saved.kosList,
    roomUnits: saved.roomUnits,
  });
});

apiRouter.delete('/kos/:id', (req, res) => {
  const kosId = Number(req.params.id);
  const db = getDbState();
  const target = db.kosList.find((k) => k.id === kosId);
  if (!target) {
    return res.status(404).json({ ok: false, message: 'Properti tidak ditemukan.' });
  }

  const nextKos = saveKosList(db.kosList.filter((k) => k.id !== kosId));
  const nextRooms = saveRoomUnits(
    db.roomUnits.map((r) => (r.kosId === kosId ? { ...r, isDeleted: true, updatedAt: Date.now() } : r))
  ).roomUnits;
  const nextApps = saveApplications(
    db.applications.map((a) =>
      a.kosId === kosId && (isPendingApplicationStatus(a.status) || a.status === 'Disetujui')
        ? { ...a, status: 'Dibatalkan' }
        : a
    )
  );
  const nextInvoices = saveInvoices(
    db.invoices.map((inv) =>
      inv.kosId === kosId &&
      (inv.status === 'Belum dibayar' || inv.status === 'Menunggu Verifikasi')
        ? { ...inv, status: 'Dibatalkan' }
        : inv
    )
  );

  return res.json({
    ok: true,
    message: `${target.name} berhasil dihapus.`,
    kosList: nextKos,
    roomUnits: nextRooms,
    applications: nextApps,
    invoices: nextInvoices,
  });
});

apiRouter.patch('/kos/:id/favorite', (req, res) => {
  const kosId = Number(req.params.id);
  const db = getDbState();
  const updated = saveKosList(
    db.kosList.map((k) => (k.id === kosId ? { ...k, isFavorite: !k.isFavorite } : k))
  );
  return res.json({ ok: true, kosList: updated });
});

apiRouter.patch('/rooms/:uuid', (req, res) => {
  const { uuid } = req.params;
  const { isOccupied, tenantName = '' } = req.body as {
    isOccupied: boolean;
    tenantName?: string;
  };
  const db = getDbState();
  const targetUnit = db.roomUnits.find((r) => r.uuid === uuid && !r.isDeleted);
  if (!targetUnit) {
    return res.status(404).json({ ok: false, message: 'Unit kamar tidak ditemukan.' });
  }

  const cleanTenant = isOccupied ? tenantName.trim() || `Penghuni ${targetUnit.roomNumber}` : '';
  const updatedRooms = db.roomUnits.map((r) =>
    r.uuid === uuid ? { ...r, isOccupied, tenantName: cleanTenant, updatedAt: Date.now() } : r
  );
  const saved = saveRoomUnits(updatedRooms);

  let nextApps = db.applications;
  let nextInvoices = db.invoices;
  let nextNotifs = db.notifications;

  if (targetUnit.isOccupied && !isOccupied) {
    const affectedEmails = new Set<string>();
    nextApps = saveApplications(
      db.applications.map((app) => {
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
    nextInvoices = saveInvoices(
      db.invoices.map((inv) => {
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
      saved.kosList.find((k) => k.id === targetUnit.kosId)?.name || `Kos #${targetUnit.kosId}`;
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
      nextNotifs = saveNotifications([...newNotifs, ...db.notifications]);
    }
  }

  return res.json({
    ok: true,
    message: isOccupied
      ? `Kamar ${targetUnit.roomNumber} ditandai terisi oleh ${cleanTenant}.`
      : `Kamar ${targetUnit.roomNumber} berhasil dikosongkan.`,
    kosList: saved.kosList,
    roomUnits: saved.roomUnits,
    applications: nextApps,
    invoices: nextInvoices,
    notifications: nextNotifs,
  });
});

// Applications routes
apiRouter.post('/applications', (req, res) => {
  const { kosId, form } = req.body as {
    kosId: number;
    form: {
      fullName: string;
      phoneNumber: string;
      email: string;
      rentalDuration: string;
      startDate: string;
      startDateIso: string;
      notes: string;
      ktpImageUri: string;
    };
  };

  const db = getDbState();
  const targetEmail = (form.email || '').trim().toLowerCase();
  const alreadyPending = db.applications.some(
    (app) => app.email.trim().toLowerCase() === targetEmail && isPendingApplicationStatus(app.status)
  );
  if (alreadyPending) {
    return res.status(409).json({
      ok: false,
      message: 'Anda masih memiliki pengajuan sewa yang menunggu persetujuan pemilik kos.',
    });
  }

  const kos = db.kosList.find((k) => k.id === kosId);
  if (!kos) {
    return res.status(404).json({ ok: false, message: 'Properti kos tidak ditemukan.' });
  }
  if (kos.availableRooms <= 0) {
    return res.status(400).json({ ok: false, message: 'Maaf, seluruh kamar di kos ini sedang penuh.' });
  }

  const freeRoom = db.roomUnits.find(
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
    notes: (form.notes || '').trim(),
    status: 'Pending',
    invoiceId: '',
    submittedAt: formatCurrentTimestamp(),
    ktpImageUri: form.ktpImageUri || '',
  };

  const nextApps = saveApplications([newApp, ...db.applications]);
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
  const nextNotifs = saveNotifications([notif, ...db.notifications]);

  return res.status(201).json({
    ok: true,
    applicationId: appId,
    message: 'Pengajuan sewa berhasil dikirim.',
    applications: nextApps,
    notifications: nextNotifs,
  });
});

apiRouter.post('/applications/:id/cancel', (req, res) => {
  const { id } = req.params;
  const db = getDbState();
  const target = db.applications.find((a) => a.id === id);
  if (!target) {
    return res.status(404).json({ ok: false, message: 'Pengajuan tidak ditemukan.' });
  }
  if (!isPendingApplicationStatus(target.status)) {
    return res.status(400).json({
      ok: false,
      message: 'Hanya pengajuan berstatus Pending yang dapat dibatalkan.',
    });
  }

  const nextApps = saveApplications(
    db.applications.map((a) => (a.id === id ? { ...a, status: 'Dibatalkan' } : a))
  );
  const notif: NotificationItem = {
    id: `NOTIF-CANCEL-${id}-${shortUniqueSuffix().slice(0, 3)}`,
    title: `Pengajuan ${target.kosName} dibatalkan`,
    description: `Pengajuan kamar ${target.roomNumber} telah Anda batalkan.`,
    timestamp: formatCurrentTimestamp(),
    type: 'STATUS',
    statusBadge: 'Dibatalkan',
    isPaid: false,
    recipientEmail: target.email,
  };
  const nextNotifs = saveNotifications([notif, ...db.notifications]);

  return res.json({
    ok: true,
    message: 'Pengajuan sewa berhasil dibatalkan.',
    applications: nextApps,
    notifications: nextNotifs,
  });
});

apiRouter.post('/applications/:id/approve', (req, res) => {
  const { id } = req.params;
  const db = getDbState();
  const target = db.applications.find((a) => a.id === id);
  if (!target) {
    return res.status(404).json({ ok: false, message: 'Pengajuan tidak ditemukan.' });
  }
  if (!isPendingApplicationStatus(target.status)) {
    return res.status(400).json({ ok: false, message: 'Pengajuan ini sudah diproses sebelumnya.' });
  }

  const kos = db.kosList.find((k) => k.id === target.kosId);
  if (!kos) {
    return res.status(404).json({ ok: false, message: 'Properti kos sudah tidak tersedia.' });
  }

  const activeRooms = db.roomUnits.filter((r) => r.kosId === kos.id && !r.isDeleted);
  let assignedRoom = activeRooms.find(
    (r) => r.roomNumber === target.roomNumber && !r.isOccupied
  );
  if (!assignedRoom) {
    assignedRoom = activeRooms.find((r) => !r.isOccupied);
  }
  if (!assignedRoom) {
    return res.status(400).json({
      ok: false,
      message: 'Tidak ada kamar kosong tersisa untuk properti ini.',
    });
  }

  const updatedRoomUnits = db.roomUnits.map((r) =>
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
  const saved = saveRoomUnits(updatedRoomUnits);
  const nextInvoices = saveInvoices([...generatedInvoices, ...db.invoices]);
  const nextApps = saveApplications(
    db.applications.map((a) =>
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
  const nextNotifs = saveNotifications([notif, ...db.notifications]);

  return res.json({
    ok: true,
    message: `Pengajuan ${target.fullName} disetujui & ${durationMonths} tagihan diterbitkan.`,
    kosList: saved.kosList,
    roomUnits: saved.roomUnits,
    applications: nextApps,
    invoices: nextInvoices,
    notifications: nextNotifs,
  });
});

apiRouter.post('/applications/:id/reject', (req, res) => {
  const { id } = req.params;
  const db = getDbState();
  const target = db.applications.find((a) => a.id === id);
  if (!target) {
    return res.status(404).json({ ok: false, message: 'Pengajuan tidak ditemukan.' });
  }
  if (!isPendingApplicationStatus(target.status)) {
    return res.status(400).json({ ok: false, message: 'Pengajuan sudah diproses sebelumnya.' });
  }

  const nextApps = saveApplications(
    db.applications.map((a) => (a.id === id ? { ...a, status: 'Ditolak' } : a))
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
  const nextNotifs = saveNotifications([notif, ...db.notifications]);

  return res.json({
    ok: true,
    message: `Pengajuan ${target.fullName} telah ditolak.`,
    applications: nextApps,
    notifications: nextNotifs,
  });
});

// Invoices & Payment routes
apiRouter.post('/invoices', (req, res) => {
  const payload = req.body as {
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
  };
  const db = getDbState();
  const kos = db.kosList.find((k) => k.id === payload.kosId);
  if (!kos) {
    return res.status(404).json({ ok: false, message: 'Properti kos tidak ditemukan.' });
  }
  if (!(payload.tenantName || '').trim() || !(payload.roomNumber || '').trim()) {
    return res.status(400).json({
      ok: false,
      message: 'Nama penghuni dan nomor kamar wajib diisi.',
    });
  }

  const dueDateObj = payload.dueDateIso ? parseIsoDateOrToday(payload.dueDateIso) : new Date();
  const totalAmount =
    payload.rentAmount + payload.electricityFee + payload.waterFee + payload.laundryFee;
  const cleanRoom = payload.roomNumber.replace(/[^A-Z0-9]/gi, '');
  const invId = `INV-${formatInvoiceYearMonth(dueDateObj)}-${cleanRoom}-${shortUniqueSuffix().slice(0, 3)}`;

  const newInvoice: Invoice = {
    invoiceId: invId,
    kosName: kos.name,
    roomNumber: payload.roomNumber.trim(),
    period: (payload.period || '').trim() || formatShortMonthYear(dueDateObj),
    dueDate: (payload.dueDate || '').trim() || formatShortDate(dueDateObj),
    rentAmount: payload.rentAmount,
    electricityFee: payload.electricityFee,
    waterFee: payload.waterFee,
    laundryFee: payload.laundryFee,
    totalAmount,
    status: 'Belum dibayar',
    vaNumber: `8808 0123 4567 ${String(1000 + Math.floor(Math.random() * 8999))}`,
    kosId: kos.id,
    tenantName: payload.tenantName.trim(),
    tenantEmail: (payload.tenantEmail || '').trim().toLowerCase(),
    applicationId: '',
    monthIndex: 1,
    durationMonths: 1,
    dueDateEpochDay: dateToEpochDay(dueDateObj),
    paymentProofUri: '',
  };

  const nextInvoices = saveInvoices([newInvoice, ...db.invoices]);
  let nextNotifs = db.notifications;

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
    nextNotifs = saveNotifications([notif, ...db.notifications]);
  }

  return res.status(201).json({
    ok: true,
    message: `Tagihan ${invId} berhasil diterbitkan.`,
    invoices: nextInvoices,
    notifications: nextNotifs,
  });
});

apiRouter.post('/invoices/:id/pay', (req, res) => {
  const { id } = req.params;
  const { proofUri = '', methodName = 'BCA Virtual Account' } = req.body as {
    proofUri?: string;
    methodName?: string;
  };
  const db = getDbState();
  const inv = db.invoices.find((i) => i.invoiceId === id);
  if (!inv) {
    return res.status(404).json({ ok: false, message: 'Tagihan tidak ditemukan.' });
  }
  if (inv.status === 'Lunas') {
    return res.status(400).json({ ok: false, message: 'Tagihan ini sudah berstatus Lunas.' });
  }

  const nextInvoices = saveInvoices(
    db.invoices.map((i) =>
      i.invoiceId === id
        ? {
            ...i,
            status: 'Menunggu Verifikasi',
            paymentProofUri: proofUri || i.paymentProofUri,
          }
        : i
    )
  );
  const notif: NotificationItem = {
    id: `NOTIF-PAY-${id}-${shortUniqueSuffix().slice(0, 3)}`,
    title: `Pembayaran ${inv.invoiceId} dikirim`,
    description: `${formatRupiah(inv.totalAmount)} via ${methodName} sedang menunggu verifikasi pemilik kos.`,
    timestamp: formatCurrentTimestamp(),
    type: 'PAYMENT',
    statusBadge: 'Menunggu Verifikasi',
    isPaid: false,
    recipientEmail: inv.tenantEmail,
  };
  const nextNotifs = saveNotifications([notif, ...db.notifications]);

  return res.json({
    ok: true,
    message: 'Konfirmasi pembayaran terkirim dan menunggu verifikasi pemilik kos.',
    invoices: nextInvoices,
    notifications: nextNotifs,
  });
});

apiRouter.post('/invoices/:id/verify', (req, res) => {
  const { id } = req.params;
  const db = getDbState();
  const inv = db.invoices.find((i) => i.invoiceId === id);
  if (!inv) {
    return res.status(404).json({ ok: false, message: 'Tagihan tidak ditemukan.' });
  }

  const nextInvoices = saveInvoices(
    db.invoices.map((i) => (i.invoiceId === id ? { ...i, status: 'Lunas' } : i))
  );
  const notif: NotificationItem = {
    id: `NOTIF-LUNAS-${id}`,
    title: `Pembayaran ${inv.period} lunas`,
    description: `${inv.invoiceId} · ${formatRupiah(inv.totalAmount)} telah diverifikasi oleh pemilik kos.`,
    timestamp: formatCurrentTimestamp(),
    type: 'PAYMENT',
    statusBadge: 'Lunas',
    isPaid: true,
    recipientEmail: inv.tenantEmail,
  };
  const nextNotifs = saveNotifications([notif, ...db.notifications]);

  return res.json({
    ok: true,
    message: `Tagihan ${id} berhasil dikonfirmasi Lunas.`,
    invoices: nextInvoices,
    notifications: nextNotifs,
  });
});
