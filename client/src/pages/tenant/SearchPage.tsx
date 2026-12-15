import React, { useMemo, useState } from 'react';
import {
  Crosshair,
  Heart,
  Loader2,
  Map as MapIcon,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute } from '../../types/kostelle';
import { KosCard } from '../../components/KosCard';
import { KosMapView } from '../../components/KosMapView';
import { formatRupiah } from '../../utils/formatters';
import { formatDistanceLabel } from '../../utils/location';

interface SearchPageProps {
  onNavigate: (route: AppRoute) => void;
}

const ROOM_TYPES = ['Semua', 'Putri', 'Putra', 'Campur'];
const FACILITY_OPTIONS = ['Semua', 'AC', 'Wi-Fi', 'KM dalam', 'Parkir', 'Dapur', 'Meja Kerja'];

export const SearchPage: React.FC<SearchPageProps> = ({ onNavigate }) => {
  const {
    kosList,
    searchQuery,
    setSearchQuery,
    searchFilters,
    setSearchFilters,
    gpsState,
    refreshUserLocation,
    useCampusMockLocation,
    toggleFavorite,
  } = useKostella();

  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapFocusedKosId, setMapFocusedKosId] = useState<number | undefined>(undefined);

  const hasLiveGps = gpsState.status === 'ready';

  const filteredKosList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = kosList.filter((kos) => {
      const matchesQuery =
        !q ||
        kos.name.toLowerCase().includes(q) ||
        kos.address.toLowerCase().includes(q) ||
        kos.roomType.toLowerCase().includes(q);
      const matchesBudget = !searchFilters.underBudget15 || kos.priceInt <= 1_500_000;
      const matchesType =
        searchFilters.selectedType === 'Semua' ||
        kos.roomType.toLowerCase() === searchFilters.selectedType.toLowerCase();
      const matchesFacility =
        searchFilters.selectedFacility === 'Semua' ||
        kos.facilities.some(
          (f) => f.toLowerCase() === searchFilters.selectedFacility.toLowerCase()
        );
      const matchesFav = !searchFilters.onlyFavorites || kos.isFavorite;
      return matchesQuery && matchesBudget && matchesType && matchesFacility && matchesFav;
    });

    if (searchFilters.sortByNearest) {
      return [...filtered].sort((a, b) => a.distanceMeters - b.distanceMeters);
    }
    return filtered;
  }, [kosList, searchFilters, searchQuery]);

  const activeFilterCount =
    (searchFilters.underBudget15 ? 1 : 0) +
    (searchFilters.selectedType !== 'Semua' ? 1 : 0) +
    (searchFilters.selectedFacility !== 'Semua' ? 1 : 0) +
    (searchFilters.onlyFavorites ? 1 : 0) +
    (searchFilters.sortByNearest ? 1 : 0);

  const resetFilters = () => {
    setSearchQuery('');
    setSearchFilters({
      underBudget15: false,
      selectedType: 'Semua',
      selectedFacility: 'Semua',
      onlyFavorites: false,
      sortByNearest: false,
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Header & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E293B] tracking-tight">
            Temukan Kos Pilihan Anda
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {filteredKosList.length} properti tersedia di sekitar Sleman &amp; kampus UGM
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMapFocusedKosId(filteredKosList[0]?.id);
              setShowMapModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#1E293B] transition-colors whitespace-nowrap"
          >
            <MapIcon className="w-4 h-4 text-[#6F5E4E]" />
            <span>Peta Lokasi</span>
          </button>
          <button
            type="button"
            onClick={() => setShowFilterModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#1E293B] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#6F5E4E]" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#6F5E4E] text-white text-[10px] font-bold tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari nama kos, alamat, atau tipe (Putri/Putra/Campur)..."
          className="w-full pl-11 pr-10 py-3 rounded-2xl border border-[#E2E8F0] bg-white text-sm text-[#1E293B] placeholder:text-[#64748B] focus:outline-none focus:border-[#6F5E4E] shadow-xs"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#64748B] hover:bg-slate-100"
            aria-label="Hapus pencarian"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* GPS Status Banner */}
      <div className="bg-[#EFEAE4]/70 border border-[#E2E8F0] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm">
          {gpsState.status === 'loading' ? (
            <Loader2 className="w-4 h-4 text-[#6F5E4E] animate-spin shrink-0" />
          ) : (
            <Crosshair className="w-4 h-4 text-[#6F5E4E] shrink-0" />
          )}
          <span className="font-medium text-[#1E293B]">
            {gpsState.status === 'idle' &&
              'Aktifkan GPS untuk menghitung jarak kos secara akurat dari posisi Anda.'}
            {gpsState.status === 'loading' && 'Mengambil koordinat GPS Anda...'}
            {gpsState.status === 'ready' &&
              `Jarak dihitung dari lokasi Anda (${gpsState.updatedAtLabel}).`}
            {gpsState.status === 'denied' &&
              'Izin lokasi ditolak browser. Anda dapat mengizinkan akses atau gunakan titik UGM.'}
            {gpsState.status === 'unavailable' && gpsState.message}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {(gpsState.status === 'denied' || gpsState.status === 'unavailable') && (
            <button
              type="button"
              onClick={useCampusMockLocation}
              className="px-3 py-1.5 rounded-xl border border-[#6F5E4E] text-[#534538] hover:bg-white text-xs font-semibold whitespace-nowrap transition-colors"
            >
              Gunakan Titik UGM
            </button>
          )}
          <button
            type="button"
            onClick={refreshUserLocation}
            disabled={gpsState.status === 'loading'}
            className="px-3.5 py-1.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap transition-colors"
          >
            {gpsState.status === 'ready' ? 'Perbarui Lokasi' : 'Aktifkan GPS'}
          </button>
        </div>
      </div>

      {/* Quick Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            if (!hasLiveGps && gpsState.status !== 'loading') {
              refreshUserLocation();
            }
            setSearchFilters((f) => ({ ...f, sortByNearest: !f.sortByNearest }));
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
            searchFilters.sortByNearest
              ? 'bg-[#6F5E4E] text-white border-[#6F5E4E]'
              : 'bg-white text-[#1E293B] border-[#E2E8F0] hover:bg-slate-50'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>Terdekat</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setSearchFilters((f) => ({ ...f, underBudget15: !f.underBudget15 }))
          }
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
            searchFilters.underBudget15
              ? 'bg-[#6F5E4E] text-white border-[#6F5E4E]'
              : 'bg-white text-[#1E293B] border-[#E2E8F0] hover:bg-slate-50'
          }`}
        >
          ≤ Rp1,5 juta
        </button>

        {ROOM_TYPES.filter((t) => t !== 'Semua').map((type) => {
          const active = searchFilters.selectedType === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() =>
                setSearchFilters((f) => ({
                  ...f,
                  selectedType: active ? 'Semua' : type,
                }))
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#6F5E4E] text-white border-[#6F5E4E]'
                  : 'bg-white text-[#1E293B] border-[#E2E8F0] hover:bg-slate-50'
              }`}
            >
              Kos {type}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() =>
            setSearchFilters((f) => ({ ...f, onlyFavorites: !f.onlyFavorites }))
          }
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
            searchFilters.onlyFavorites
              ? 'bg-[#6F5E4E] text-white border-[#6F5E4E]'
              : 'bg-white text-[#1E293B] border-[#E2E8F0] hover:bg-slate-50'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Favorit</span>
        </button>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-[#B91C1C] hover:bg-red-50 whitespace-nowrap"
          >
            Reset
          </button>
        )}
      </div>

      {/* Results Grid */}
      {filteredKosList.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center">
          <p className="text-base font-bold text-[#1E293B]">
            Tidak ada kos yang sesuai filter Anda
          </p>
          <p className="text-sm text-[#64748B] mt-1 mb-5">
            Coba ubah kata kunci pencarian atau reset filter untuk melihat semua kos.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-sm font-semibold"
          >
            Reset Semua Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredKosList.map((kos) => (
            <KosCard
              key={kos.id}
              kos={kos}
              hasLiveGps={hasLiveGps}
              onSelect={(kosId) => onNavigate({ name: 'detail', kosId })}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}

      {/* Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1E293B]">Filter Pencarian Kos</h2>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="p-1 rounded-lg text-[#64748B] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E293B] mb-2">Tipe Kos</label>
              <div className="flex flex-wrap gap-2">
                {ROOM_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSearchFilters((f) => ({ ...f, selectedType: type }))}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                      searchFilters.selectedType === type
                        ? 'bg-[#6F5E4E] text-white border-[#6F5E4E]'
                        : 'bg-white text-[#1E293B] border-[#E2E8F0]'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E293B] mb-2">
                Fasilitas Utama
              </label>
              <div className="flex flex-wrap gap-2">
                {FACILITY_OPTIONS.map((fac) => (
                  <button
                    key={fac}
                    type="button"
                    onClick={() => setSearchFilters((f) => ({ ...f, selectedFacility: fac }))}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                      searchFilters.selectedFacility === fac
                        ? 'bg-[#6F5E4E] text-white border-[#6F5E4E]'
                        : 'bg-white text-[#1E293B] border-[#E2E8F0]'
                    }`}
                  >
                    {fac}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center justify-between p-3 rounded-xl border border-[#E2E8F0] cursor-pointer">
                <span className="text-sm font-medium text-[#1E293B]">
                  Harga sewa ≤ Rp1.500.000 /bulan
                </span>
                <input
                  type="checkbox"
                  checked={searchFilters.underBudget15}
                  onChange={(e) =>
                    setSearchFilters((f) => ({ ...f, underBudget15: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#6F5E4E]"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl border border-[#E2E8F0] cursor-pointer">
                <span className="text-sm font-medium text-[#1E293B]">Hanya kos favorit</span>
                <input
                  type="checkbox"
                  checked={searchFilters.onlyFavorites}
                  onChange={(e) =>
                    setSearchFilters((f) => ({ ...f, onlyFavorites: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#6F5E4E]"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl border border-[#E2E8F0] cursor-pointer">
                <span className="text-sm font-medium text-[#1E293B]">
                  Urutkan dari jarak terdekat
                </span>
                <input
                  type="checkbox"
                  checked={searchFilters.sortByNearest}
                  onChange={(e) =>
                    setSearchFilters((f) => ({ ...f, sortByNearest: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#6F5E4E]"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#64748B]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-sm font-bold"
              >
                Terapkan Filter ({filteredKosList.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Map Modal */}
      {showMapModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#1E293B]">Peta Sebaran Kos</h2>
                <p className="text-xs text-[#64748B]">
                  Ketuk pin harga pada peta untuk melihat detail kos
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMapModal(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <KosMapView
              kosList={filteredKosList.length > 0 ? filteredKosList : kosList}
              selectedKosId={mapFocusedKosId}
              userCoordinates={gpsState.status === 'ready' ? gpsState.coordinates : undefined}
              onSelectKos={(id) => setMapFocusedKosId(id)}
              heightClass="h-80"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(filteredKosList.length > 0 ? filteredKosList : kosList).map((kos) => (
                <div
                  key={kos.id}
                  onClick={() => setMapFocusedKosId(kos.id)}
                  className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-3 transition-colors ${
                    mapFocusedKosId === kos.id
                      ? 'border-[#6F5E4E] bg-[#EFEAE4]/50'
                      : 'border-[#E2E8F0] hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1E293B] truncate">{kos.name}</p>
                    <p className="text-xs text-[#64748B] tabular-nums">
                      {formatRupiah(kos.priceInt)} ·{' '}
                      {hasLiveGps
                        ? formatDistanceLabel(kos.distanceMeters)
                        : kos.distanceToCampus}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMapModal(false);
                      onNavigate({ name: 'detail', kosId: kos.id });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#6F5E4E] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Buka
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
