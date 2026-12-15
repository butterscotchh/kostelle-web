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

  const [selectedKosId, setSelectedKosId] = useState<number | null>(null);
  const [roomFilter, setRoomFilter] = useState<'Semua' | 'Terisi' | 'Kosong'>('Semua');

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

  if (selectedKos) {
    const allUnits = activeRoomsByKos.get(selectedKos.id) || [];
    const occupiedCount = allUnits.filter((u) => u.isOccupied).length;

    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <button
          type="button"
          onClick={() => setSelectedKosId(null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#4B3F35] hover:text-[#3A3028]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Properti</span>
        </button>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-extrabold text-[#111827]">
              {selectedKos.name}
            </h1>
            <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
              {selectedKos.address} · {occupiedCount}/{allUnits.length} kamar terisi
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F4F2EE]">
            {(['Semua', 'Terisi', 'Kosong'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRoomFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                  roomFilter === tab ? 'bg-white text-[#111827] shadow-xs' : 'text-[#6B7280]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {selectedKosRooms.map((unit) => (
            <div
              key={unit.uuid}
              onClick={() => setEditingRoom(unit)}
              className={`bg-white border rounded-xl p-4 cursor-pointer transition-all hover:shadow-xs ${
                unit.isOccupied
                  ? 'border-[#E5E7EB] hover:border-[#4B3F35]/50'
                  : 'border-[#A7F3D0] bg-[#ECFDF5]/40 hover:border-[#10B981]'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-display text-base font-extrabold text-[#111827] tabular-nums">
                  Kamar {unit.roomNumber}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                    unit.isOccupied
                      ? 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]'
                      : 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                  }`}
                >
                  {unit.isOccupied ? 'Terisi' : 'Kosong'}
                </span>
              </div>
              <p className="text-xs text-[#6B7280] truncate">
                {unit.isOccupied
                  ? `Penghuni: ${unit.tenantName || '-'}`
                  : 'Klik untuk tetapkan penghuni'}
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
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827] tracking-tight">
            Kelola Kamar &amp; Properti
          </h1>
          <p className="text-sm text-[#6B7280] mt-0.5">
            Atur unit kamar, tarif sewa, fasilitas, dan ketersediaan setiap properti kos
          </p>
        </div>
        <button
          type="button"
          onClick={() => setKosFormTarget('new')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kos Baru</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama kos, alamat, atau nama penghuni..."
            className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#E5E7EB] bg-white text-sm focus:outline-none focus:border-[#4B3F35]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F4F2EE] self-start">
          {(['Semua', 'Ada Kamar Kosong', 'Penuh'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setAvailabilityFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-colors ${
                availabilityFilter === tab
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#6B7280]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filteredKos.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-12 text-center">
          <Building2 className="w-8 h-8 text-[#6B7280] mx-auto mb-2" />
          <p className="font-display text-sm font-bold text-[#111827]">
            Properti tidak ditemukan
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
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
                className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div className="p-5 space-y-4">
                  <div className="flex gap-3.5">
                    <img
                      src={resolveKosImageSrc(kos.id, kos.imageRes, kos.imageUri)}
                      alt={kos.name}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-lg object-cover shrink-0 bg-[#F4F2EE]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#4B3F35]">
                          Kos {kos.roomType}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded border tabular-nums ${
                            kos.availableRooms > 0
                              ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                              : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                          }`}
                        >
                          {kos.availableRooms > 0 ? `${kos.availableRooms} kosong` : 'Penuh'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-extrabold text-[#111827] truncate mt-1">
                        {kos.name}
                      </h3>
                      <p className="text-xs text-[#6B7280] truncate">{kos.address}</p>
                      <p className="font-display text-sm font-extrabold text-[#111827] mt-1 tabular-nums">
                        {formatRupiah(kos.priceInt)}{' '}
                        <span className="text-xs font-normal text-[#6B7280]">/bln</span>
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold text-[#6B7280] tabular-nums">
                      <span>Okupansi Kamar</span>
                      <span>
                        {occupied}/{kos.totalRooms} terisi ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F3F4F6] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-[#10B981] rounded-full transition-all"
                      />
                    </div>
                    {activeTenants.length > 0 && (
                      <p className="text-[11px] text-[#6B7280] truncate">
                        Penghuni: {activeTenants.join(', ')}
                        {occupied > activeTenants.length
                          ? ` +${occupied - activeTenants.length} lainnya`
                          : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3 bg-[#F8F9FA] border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setKosFormTarget(kos)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827]"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#4B3F35]" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(kos)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-xs font-semibold text-[#B91C1C]"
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
                    className="px-3.5 py-1.5 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-bold whitespace-nowrap"
                  >
                    Kelola Unit
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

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

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-sm p-6 shadow-xl space-y-4">
            <h3 className="font-display text-base font-bold text-[#111827]">
              Hapus Properti Kos?
            </h3>
            <p className="text-sm text-[#4B5563]">
              <strong>{deleteTarget.name}</strong> akan dihapus beserta unit kamarnya. Pengajuan
              dan tagihan yang belum lunas terkait properti ini akan dibatalkan.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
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
                className="px-4 py-2 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold"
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
    <div className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#4B3F35]" />
            <h3 className="font-display text-base font-bold text-[#111827]">
              Kelola Kamar {unit.roomNumber}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F2EE]">
          <button
            type="button"
            onClick={() => setIsOccupied(true)}
            className={`py-2 rounded-lg text-xs font-bold ${
              isOccupied ? 'bg-white text-[#111827] shadow-xs' : 'text-[#6B7280]'
            }`}
          >
            Terisi
          </button>
          <button
            type="button"
            onClick={() => setIsOccupied(false)}
            className={`py-2 rounded-lg text-xs font-bold ${
              !isOccupied ? 'bg-white text-[#111827] shadow-xs' : 'text-[#6B7280]'
            }`}
          >
            Kosong
          </button>
        </div>

        {isOccupied ? (
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">
              Nama Penghuni
            </label>
            <input
              type="text"
              value={tenantName}
              onChange={(e) => setTenantName(e.target.value)}
              placeholder={`Penghuni ${unit.roomNumber}`}
              className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
            />
          </div>
        ) : (
          <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
            Mengosongkan kamar ini akan otomatis membatalkan pengajuan disetujui dan tagihan
            belum lunas untuk kamar {unit.roomNumber}.
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onSave(isOccupied, tenantName)}
            className="px-4 py-2 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-bold"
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
    <div className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#111827]">
            {initialKos ? `Edit ${initialKos.name}` : 'Tambah Properti Kos Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <img
              src={resolveKosImageSrc(previewKos.id, previewKos.imageRes, imageUri)}
              alt="Pratinjau foto kos"
              className="w-24 h-16 rounded-lg object-cover border border-[#E5E7EB]"
            />
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827] cursor-pointer">
              <Camera className="w-4 h-4 text-[#4B3F35]" />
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
              <label className="block text-xs font-semibold text-[#111827] mb-1">Nama Kos</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Tipe Kos
              </label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm bg-white focus:outline-none focus:border-[#4B3F35]"
              >
                <option value="Putri">Putri</option>
                <option value="Putra">Putra</option>
                <option value="Campur">Campur</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">
              Alamat Lengkap
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Sewa / Bln (Rp)
              </label>
              <input
                type="number"
                min={100000}
                step={50000}
                value={priceInt}
                onChange={(e) => setPriceInt(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Listrik (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={electricityFee}
                onChange={(e) => setElectricityFee(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Air (Rp)</label>
              <input
                type="number"
                min={0}
                step={10000}
                value={waterFee}
                onChange={(e) => setWaterFee(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Laundry (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={laundryFee}
                onChange={(e) => setLaundryFee(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Total Unit Kamar
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={totalRooms}
                onChange={(e) => setTotalRooms(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
            {!initialKos && (
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1">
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
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
                />
              </div>
            )}
            <div className={initialKos ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Jarak ke Kampus
              </label>
              <input
                type="text"
                value={distanceToCampus}
                onChange={(e) => setDistanceToCampus(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-2">Fasilitas</label>
            <div className="flex flex-wrap gap-2">
              {FACILITY_PRESETS.map((fac) => {
                const active = facilities.includes(fac);
                return (
                  <button
                    key={fac}
                    type="button"
                    onClick={() => toggleFacility(fac)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      active
                        ? 'bg-[#4B3F35] text-white border-[#4B3F35]'
                        : 'bg-white text-[#111827] border-[#E5E7EB]'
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
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Latitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value) || -7.765)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Longitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value) || 110.376)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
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
              className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-bold"
            >
              {initialKos ? 'Simpan Perubahan' : 'Simpan Properti'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
