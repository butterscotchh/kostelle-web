import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Camera,
  Edit3,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { KosFormPayload, useKostella } from '../../context/KostellaContext';
import { Kos, RoomUnit } from '../../types/kostelle';
import {
  formatRupiah,
  getKosOccupiedRooms,
  resolveKosImageSrc,
} from '../../utils/formatters';
import { KosMapView } from '../../components/KosMapView';

interface ManageRoomsPageProps {
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const FACILITY_PRESETS = [
  'AC',
  'Wi-Fi',
  'KM dalam',
  'Parkir',
  'Dapur',
  'Meja Kerja',
  '3 x 4 m',
  'CCTV',
];

export const ManageRoomsPage: React.FC<ManageRoomsPageProps> = ({ onShowToast }) => {
  const {
    kosList,
    roomUnits,
    addOrUpdateKos,
    deleteKos,
    updateRoomOccupant,
  } = useKostella();

  const [query, setQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<
    'Semua' | 'Ada Kamar Kosong' | 'Penuh'
  >('Semua');

  // Drill-down property ID
  const [selectedKosId, setSelectedKosId] = useState<number | null>(null);
  const [roomFilter, setRoomFilter] = useState<'Semua' | 'Terisi' | 'Kosong'>('Semua');

  // Modals
  const [kosFormTarget, setKosFormTarget] = useState<Kos | 'new' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Kos | null>(null);
  const [editingRoom, setEditingRoom] = useState<RoomUnit | null>(null);

  const activeRoomsByKos = useMemo(() => {
    const map = new Map<number, RoomUnit[]>();
    roomUnits
      .filter((r) => !r.isDeleted)
      .forEach((r) => {
        const list = map.get(r.kosId) || [];
        list.push(r);
        map.set(r.kosId, list);
      });
    return map;
  }, [roomUnits]);

  const filteredKos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return kosList.filter((kos) => {
      const units = activeRoomsByKos.get(kos.id) || [];
      const matchesTenant = units.some((u) => u.tenantName.toLowerCase().includes(q));
      const matchesText =
        !q ||
        kos.name.toLowerCase().includes(q) ||
        kos.address.toLowerCase().includes(q) ||
        matchesTenant;
      const matchesAvail =
        availabilityFilter === 'Semua' ||
        (availabilityFilter === 'Ada Kamar Kosong' && kos.availableRooms > 0) ||
        (availabilityFilter === 'Penuh' && kos.availableRooms <= 0);
      return matchesText && matchesAvail;
    });
  }, [activeRoomsByKos, availabilityFilter, kosList, query]);

  const selectedKos = useMemo(
    () => kosList.find((k) => k.id === selectedKosId) || null,
    [kosList, selectedKosId]
  );

  const selectedKosRooms = useMemo(() => {
    if (!selectedKos) return [];
    const units = activeRoomsByKos.get(selectedKos.id) || [];
    return units.filter((u) => {
      if (roomFilter === 'Terisi') return u.isOccupied;
      if (roomFilter === 'Kosong') return !u.isOccupied;
      return true;
    });
  }, [activeRoomsByKos, roomFilter, selectedKos]);

  // Drill-down Room Units view
  if (selectedKos) {
    const allUnits = activeRoomsByKos.get(selectedKos.id) || [];
    const occupiedCount = allUnits.filter((u) => u.isOccupied).length;

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <button
          type="button"
          onClick={() => setSelectedKosId(null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#6F5E4E] hover:text-[#534538]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Properti</span>
        </button>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-[#1E293B]">{selectedKos.name}</h1>
            <p className="text-xs text-[#64748B] mt-0.5">
              {selectedKos.address} · {occupiedCount}/{allUnits.length} kamar terisi
            </p>
          </div>
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#EFEAE4]">
            {(['Semua', 'Terisi', 'Kosong'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRoomFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  roomFilter === tab ? 'bg-white text-[#1E293B] shadow-xs' : 'text-[#64748B]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {selectedKosRooms.map((unit) => (
            <div
              key={unit.uuid}
              onClick={() => setEditingRoom(unit)}
              className={`bg-white border rounded-2xl p-4 cursor-pointer transition-all hover:shadow-sm ${
                unit.isOccupied
                  ? 'border-[#E2E8F0] hover:border-[#6F5E4E]/50'
                  : 'border-emerald-200 bg-emerald-50/20 hover:border-emerald-400'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-base font-extrabold text-[#1E293B] tabular-nums">
                  Kamar {unit.roomNumber}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${
                    unit.isOccupied
                      ? 'bg-slate-100 text-slate-700 border-slate-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {unit.isOccupied ? 'Terisi' : 'Kosong'}
                </span>
              </div>
              <p className="text-xs text-[#64748B]">
                {unit.isOccupied
                  ? `Penghuni: ${unit.tenantName || '-'}`
                  : 'Ketuk untuk tetapkan penghuni'}
              </p>
            </div>
          ))}
        </div>

        {editingRoom && (
          <RoomOccupantEditModal
            unit={editingRoom}
            onClose={() => setEditingRoom(null)}
            onSave={async (isOccupied, tenantName) => {
              const res = await updateRoomOccupant(editingRoom.uuid, isOccupied, tenantName);
              setEditingRoom(null);
              onShowToast(
                res.message || 'Status kamar diperbarui.',
                res.ok ? 'success' : 'error'
              );
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E293B] tracking-tight">
            Kamar &amp; Properti
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Kelola unit kamar, harga sewa, dan ketersediaan setiap properti
          </p>
        </div>
        <button
          type="button"
          onClick={() => setKosFormTarget('new')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs sm:text-sm font-bold whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kos</span>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama kos, alamat, atau nama penghuni..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm focus:outline-none focus:border-[#6F5E4E]"
          />
        </div>
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#EFEAE4] self-start">
          {(['Semua', 'Ada Kamar Kosong', 'Penuh'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setAvailabilityFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                availabilityFilter === tab
                  ? 'bg-white text-[#1E293B] shadow-xs'
                  : 'text-[#64748B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Property Cards */}
      {filteredKos.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center">
          <Building2 className="w-8 h-8 text-[#64748B] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#1E293B]">Properti tidak ditemukan</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredKos.map((kos) => {
            const occupied = getKosOccupiedRooms(kos);
            const pct =
              kos.totalRooms > 0 ? Math.round((occupied / kos.totalRooms) * 100) : 0;
            const units = activeRoomsByKos.get(kos.id) || [];
            const activeTenants = units
              .filter((u) => u.isOccupied && u.tenantName)
              .slice(0, 3)
              .map((u) => u.tenantName);

            return (
              <div
                key={kos.id}
                className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div className="p-5 space-y-4">
                  <div className="flex gap-4">
                    <img
                      src={resolveKosImageSrc(kos.id, kos.imageRes, kos.imageUri)}
                      alt={kos.name}
                      className="w-24 h-20 rounded-xl object-cover shrink-0 bg-[#EFEAE4]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#6F5E4E]">
                          Kos {kos.roomType}
                        </span>
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-md border tabular-nums ${
                            kos.availableRooms > 0
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-red-50 text-red-800 border-red-200'
                          }`}
                        >
                          {kos.availableRooms > 0
                            ? `${kos.availableRooms} kosong`
                            : 'Penuh'}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-[#1E293B] truncate mt-1">
                        {kos.name}
                      </h3>
                      <p className="text-xs text-[#64748B] truncate">{kos.address}</p>
                      <p className="text-sm font-extrabold text-[#1E293B] mt-1 tabular-nums">
                        {formatRupiah(kos.priceInt)}{' '}
                        <span className="text-xs font-normal text-[#64748B]">/bulan</span>
                      </p>
                    </div>
                  </div>

                  {/* Occupancy bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold text-[#64748B] tabular-nums">
                      <span>Okupansi Kamar</span>
                      <span>
                        {occupied}/{kos.totalRooms} terisi ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EFEAE4] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-[#6F5E4E] rounded-full transition-all"
                      />
                    </div>
                    {activeTenants.length > 0 && (
                      <p className="text-[11px] text-[#64748B] truncate">
                        Penghuni: {activeTenants.join(', ')}
                        {occupied > activeTenants.length
                          ? ` +${occupied - activeTenants.length} lainnya`
                          : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3 bg-[#F9FAFB] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setKosFormTarget(kos)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#1E293B]"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#6F5E4E]" />
                      <span>Edit Info</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(kos)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setRoomFilter('Semua');
                      setSelectedKosId(kos.id);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold whitespace-nowrap"
                  >
                    Kelola Unit Kamar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Kos Modal */}
      {kosFormTarget && (
        <OwnerKosFormModal
          initialKos={kosFormTarget === 'new' ? undefined : kosFormTarget}
          onClose={() => setKosFormTarget(null)}
          onSubmit={async (payload) => {
            const res = await addOrUpdateKos(payload);
            if (res.ok) setKosFormTarget(null);
            onShowToast(
              res.message || 'Properti disimpan.',
              res.ok ? 'success' : 'error'
            );
          }}
        />
      )}

      {/* Delete Kos Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-sm p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-[#1E293B]">Hapus Properti Kos?</h3>
            <p className="text-sm text-[#64748B]">
              <strong>{deleteTarget.name}</strong> akan dihapus beserta unit kamarnya. Pengajuan
              dan tagihan yang belum lunas terkait properti ini akan dibatalkan.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#64748B]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await deleteKos(deleteTarget.id);
                  setDeleteTarget(null);
                  onShowToast(res.message || 'Kos dihapus.', res.ok ? 'success' : 'error');
                }}
                className="px-4 py-2 rounded-xl bg-[#B91C1C] hover:bg-red-800 text-white text-xs font-bold"
              >
                Ya, Hapus Kos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const RoomOccupantEditModal: React.FC<{
  unit: RoomUnit;
  onClose: () => void;
  onSave: (isOccupied: boolean, tenantName: string) => void;
}> = ({ unit, onClose, onSave }) => {
  const [isOccupied, setIsOccupied] = useState(unit.isOccupied);
  const [tenantName, setTenantName] = useState(unit.tenantName);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#6F5E4E]" />
            <h3 className="text-base font-bold text-[#1E293B]">
              Kelola Kamar {unit.roomNumber}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#64748B] hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#EFEAE4]">
          <button
            type="button"
            onClick={() => setIsOccupied(true)}
            className={`py-2 rounded-lg text-xs font-bold ${
              isOccupied ? 'bg-white text-[#1E293B] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            Terisi
          </button>
          <button
            type="button"
            onClick={() => setIsOccupied(false)}
            className={`py-2 rounded-lg text-xs font-bold ${
              !isOccupied ? 'bg-white text-[#1E293B] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            Kosong
          </button>
        </div>

        {isOccupied ? (
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">
              Nama Penghuni
            </label>
            <input
              type="text"
              value={tenantName}
              onChange={(e) => setTenantName(e.target.value)}
              placeholder={`Penghuni ${unit.roomNumber}`}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
            />
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            Mengosongkan kamar ini akan otomatis membatalkan pengajuan disetujui dan tagihan
            belum lunas untuk kamar {unit.roomNumber}.
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#64748B]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onSave(isOccupied, tenantName)}
            className="px-4 py-2 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold"
          >
            Simpan Status Kamar
          </button>
        </div>
      </div>
    </div>
  );
};

const OwnerKosFormModal: React.FC<{
  initialKos?: Kos;
  onClose: () => void;
  onSubmit: (payload: KosFormPayload) => void;
}> = ({ initialKos, onClose, onSubmit }) => {
  const [name, setName] = useState(initialKos?.name || '');
  const [address, setAddress] = useState(initialKos?.address || '');
  const [roomType, setRoomType] = useState(initialKos?.roomType || 'Putri');
  const [priceInt, setPriceInt] = useState(initialKos?.priceInt ?? 1250000);
  const [electricityFee, setElectricityFee] = useState(initialKos?.electricityFee ?? 100000);
  const [waterFee, setWaterFee] = useState(initialKos?.waterFee ?? 50000);
  const [laundryFee, setLaundryFee] = useState(initialKos?.laundryFee ?? 75000);
  const [totalRooms, setTotalRooms] = useState(initialKos?.totalRooms ?? 8);
  const [availableRooms, setAvailableRooms] = useState(initialKos?.availableRooms ?? 4);
  const [distanceToCampus, setDistanceToCampus] = useState(
    initialKos?.distanceToCampus || '850 m ke UGM'
  );
  const [facilities, setFacilities] = useState<string[]>(
    initialKos?.facilities || ['AC', 'Wi-Fi', 'KM dalam']
  );
  const [latitude, setLatitude] = useState(initialKos?.latitude ?? -7.765);
  const [longitude, setLongitude] = useState(initialKos?.longitude ?? 110.376);
  const [imageUri, setImageUri] = useState(initialKos?.imageUri || '');

  const previewKos: Kos = {
    id: initialKos?.id || 999,
    name: name || 'Kos Baru',
    category: `${roomType} · ${availableRooms} kamar`,
    address: address || 'Sleman, Yogyakarta',
    price: `${formatRupiah(priceInt)} /bulan`,
    rating: 4.8,
    reviewCount: 1,
    distanceToCampus,
    facilities,
    imageRes: initialKos?.imageRes || 'kos1',
    imageUri,
    priceInt,
    electricityFee,
    waterFee,
    laundryFee,
    availableRooms,
    totalRooms,
    roomType,
    distanceMeters: 850,
    latitude,
    longitude,
    isFavorite: false,
  };

  const toggleFacility = (fac: string) => {
    setFacilities((prev) =>
      prev.includes(fac) ? prev.filter((f) => f !== fac) : [...prev, fac]
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageUri(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      id: initialKos?.id,
      name,
      address,
      roomType,
      priceInt,
      electricityFee,
      waterFee,
      laundryFee,
      totalRooms,
      availableRooms,
      distanceToCampus,
      facilities,
      latitude,
      longitude,
      imageUri,
      imageRes: initialKos?.imageRes,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="text-base font-bold text-[#1E293B]">
            {initialKos ? `Edit ${initialKos.name}` : 'Tambah Properti Kos Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <img
              src={resolveKosImageSrc(previewKos.id, previewKos.imageRes, imageUri)}
              alt="Pratinjau foto kos"
              className="w-24 h-16 rounded-xl object-cover border border-[#E2E8F0]"
            />
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#1E293B] cursor-pointer">
              <Camera className="w-4 h-4 text-[#6F5E4E]" />
              <span>Unggah Foto Kos</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Nama Kos
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Tipe Kos
              </label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white focus:outline-none focus:border-[#6F5E4E]"
              >
                <option value="Putri">Putri</option>
                <option value="Putra">Putra</option>
                <option value="Campur">Campur</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">
              Alamat Lengkap
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Sewa / Bln (Rp)
              </label>
              <input
                type="number"
                min={100000}
                step={50000}
                value={priceInt}
                onChange={(e) => setPriceInt(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Listrik (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={electricityFee}
                onChange={(e) => setElectricityFee(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Air (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={waterFee}
                onChange={(e) => setWaterFee(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Laundry (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={laundryFee}
                onChange={(e) => setLaundryFee(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Total Unit Kamar
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={totalRooms}
                onChange={(e) => setTotalRooms(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
            {!initialKos && (
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Kamar Kosong Awal
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalRooms}
                  value={availableRooms}
                  onChange={(e) =>
                    setAvailableRooms(
                      Math.min(totalRooms, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
                />
              </div>
            )}
            <div className={initialKos ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Jarak ke Kampus
              </label>
              <input
                type="text"
                value={distanceToCampus}
                onChange={(e) => setDistanceToCampus(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-2">
              Fasilitas
            </label>
            <div className="flex flex-wrap gap-2">
              {FACILITY_PRESETS.map((fac) => {
                const active = facilities.includes(fac);
                return (
                  <button
                    key={fac}
                    type="button"
                    onClick={() => toggleFacility(fac)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                      active
                        ? 'bg-[#6F5E4E] text-white border-[#6F5E4E]'
                        : 'bg-white text-[#1E293B] border-[#E2E8F0]'
                    }`}
                  >
                    {fac}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Latitude GPS
              </label>
              <input
                type="number"
                step="0.0001"
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value) || -7.765)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Longitude GPS
              </label>
              <input
                type="number"
                step="0.0001"
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value) || 110.376)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
          </div>

          <KosMapView
            kosList={[previewKos]}
            selectedKosId={previewKos.id}
            heightClass="h-40"
            showDirectionsLink={false}
          />

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#64748B]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold"
            >
              {initialKos ? 'Simpan Perubahan' : 'Simpan Properti'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
