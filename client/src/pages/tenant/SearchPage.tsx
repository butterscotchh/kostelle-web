import React, { useMemo, useState } from 'react';
import {
  Crosshair,
  Heart,
  LayoutGrid,
  Loader2,
  Map as MapIcon,
  MapPin,
  RotateCcw,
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
    toggleFavorite,
  } = useKostella();

  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [mapFocusedKosId, setMapFocusedKosId] = useState<number | undefined>(undefined);

  const hasLiveGps = gpsState.status === 'ready';

  const filteredKosList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = kosList.filter((kos) => {
      const matchesQuery =
        !q ||
        kos.name.toLowerCase().includes(q) ||
        kos.address.toLowerCase().includes(q) ||
        kos.roomType.toLowerCase().includes(q) ||
        kos.facilities.some((fac) => fac.toLowerCase().includes(q));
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

  const renderFilterSections = () => (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-3">
          Tipe Penghuni Kos
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {ROOM_TYPES.map((type) => {
            const active = searchFilters.selectedType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setSearchFilters((f) => ({ ...f, selectedType: type }))}
                className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#4B3F35] text-white border-[#4B3F35]'
                    : 'bg-white text-[#111827] border-[#E5E7EB] hover:bg-[#F9FAFB]'
                }`}
              >
                {type === 'Semua' ? 'Semua Tipe' : `Kos ${type}`}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#F3F4F6] pt-5">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-3">
          Harga &amp; Preferensi
        </h3>
        <div className="space-y-2.5">
          <label className="flex items-center justify-between gap-2 text-sm text-[#111827] cursor-pointer">
            <span>Harga ≤ Rp1,5 juta /bln</span>
            <input
              type="checkbox"
              checked={searchFilters.underBudget15}
              onChange={(e) =>
                setSearchFilters((f) => ({ ...f, underBudget15: e.target.checked }))
              }
              className="w-4 h-4 accent-[#10B981] rounded"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-sm text-[#111827] cursor-pointer">
            <span>Hanya kos favorit</span>
            <input
              type="checkbox"
              checked={searchFilters.onlyFavorites}
              onChange={(e) =>
                setSearchFilters((f) => ({ ...f, onlyFavorites: e.target.checked }))
              }
              className="w-4 h-4 accent-[#10B981] rounded"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-sm text-[#111827] cursor-pointer">
            <span>Urutkan terdekat ke UGM</span>
            <input
              type="checkbox"
              checked={searchFilters.sortByNearest}
              onChange={(e) => {
                const checked = e.target.checked;
                if (checked && !hasLiveGps && gpsState.status !== 'loading') {
                  refreshUserLocation();
                }
                setSearchFilters((f) => ({ ...f, sortByNearest: checked }));
              }}
              className="w-4 h-4 accent-[#10B981] rounded"
            />
          </label>
        </div>
      </div>

      <div className="border-t border-[#F3F4F6] pt-5">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-3">
          Fasilitas Utama
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {FACILITY_OPTIONS.map((fac) => {
            const active = searchFilters.selectedFacility === fac;
            return (
              <button
                key={fac}
                type="button"
                onClick={() => setSearchFilters((f) => ({ ...f, selectedFacility: fac }))}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#ECFDF5] text-[#047857] border-[#10B981]'
                    : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:bg-[#F9FAFB]'
                }`}
              >
                {fac}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#F3F4F6] pt-5 space-y-2.5">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#6B7280]">
          Titik Referensi Kampus
        </h3>
        <p className="text-xs text-[#6B7280] leading-relaxed">
          {gpsState.status === 'ready'
            ? `Aktif (${gpsState.updatedAtLabel})`
            : 'Hitung jarak tiap properti dari Bundaran UGM.'}
        </p>
        <button
          type="button"
          onClick={refreshUserLocation}
          disabled={gpsState.status === 'loading'}
          className="w-full py-2 px-3 rounded-lg border border-[#D1D5DB] bg-[#F8F9FA] hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 transition-colors"
        >
          {gpsState.status === 'loading' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4B3F35]" />
          ) : (
            <Crosshair className="w-3.5 h-3.5 text-[#10B981]" />
          )}
          <span>{gpsState.status === 'ready' ? 'Hitung Ulang Jarak' : 'Hitung Jarak ke UGM'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Mobile Search Input (Desktop search lives in top storefront bar) */}
      <div className="md:hidden mb-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama kos, area Pogung, atau tipe..."
            className="w-full h-11 pl-10 pr-9 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#4B3F35]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B7280]"
              aria-label="Hapus pencarian"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Desktop Persistent Left Filter Sidebar (Tokopedia / Mamikos Catalog Pattern) */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 bg-white border border-[#E5E7EB] rounded-xl p-5">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E5E7EB]">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#4B3F35]" />
              <h2 className="font-display text-sm font-extrabold text-[#111827]">Filter Katalog</h2>
            </div>
            {(activeFilterCount > 0 || searchQuery) && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
          {renderFilterSections()}
        </aside>

        {/* Main Marketplace Catalog Area */}
        <section className="lg:col-span-9 space-y-5">
          {/* Catalog Header & View Switcher */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
                Katalog Kos Sekitar UGM &amp; Sleman
              </h1>
              <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5 tabular-nums">
                Menampilkan <strong className="text-[#111827]">{filteredKosList.length}</strong>{' '}
                properti kos terverifikasi
                {searchQuery ? ` untuk "${searchQuery}"` : ''}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowMobileFilter(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#111827]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#4B3F35]" />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#10B981] text-white text-[10px] font-bold tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    viewMode === 'grid'
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Grid Katalog</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMapFocusedKosId(filteredKosList[0]?.id);
                    setViewMode('map');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    viewMode === 'map'
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Peta Lokasi</span>
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Quick Filter Row */}
          <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                if (!hasLiveGps && gpsState.status !== 'loading') refreshUserLocation();
                setSearchFilters((f) => ({ ...f, sortByNearest: !f.sortByNearest }));
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                searchFilters.sortByNearest
                  ? 'bg-[#4B3F35] text-white border-[#4B3F35]'
                  : 'bg-white text-[#111827] border-[#E5E7EB]'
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
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                searchFilters.underBudget15
                  ? 'bg-[#4B3F35] text-white border-[#4B3F35]'
                  : 'bg-white text-[#111827] border-[#E5E7EB]'
              }`}
            >
              ≤ Rp1,5 jt
            </button>
            {ROOM_TYPES.filter((t) => t !== 'Semua').map((type) => {
              const active = searchFilters.selectedType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setSearchFilters((f) => ({ ...f, selectedType: active ? 'Semua' : type }))
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                    active
                      ? 'bg-[#4B3F35] text-white border-[#4B3F35]'
                      : 'bg-white text-[#111827] border-[#E5E7EB]'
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                searchFilters.onlyFavorites
                  ? 'bg-[#4B3F35] text-white border-[#4B3F35]'
                  : 'bg-white text-[#111827] border-[#E5E7EB]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Favorit</span>
            </button>
          </div>

          {/* Empty State or Catalog Grid / Map View */}
          {filteredKosList.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-12 text-center">
              <p className="font-display text-lg font-bold text-[#111827]">
                Tidak ada kos yang sesuai filter Anda
              </p>
              <p className="text-sm text-[#6B7280] mt-1 mb-5">
                Coba ubah kata kunci pencarian atau reset filter untuk melihat semua pilihan kos.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-sm font-semibold transition-colors"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : viewMode === 'map' ? (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-7">
                <KosMapView
                  kosList={filteredKosList}
                  selectedKosId={mapFocusedKosId ?? filteredKosList[0]?.id}
                  userCoordinates={gpsState.status === 'ready' ? gpsState.coordinates : undefined}
                  onSelectKos={(id) => setMapFocusedKosId(id)}
                  heightClass="h-[420px]"
                />
              </div>
              <div className="xl:col-span-5 space-y-3 max-h-[490px] overflow-y-auto pr-1">
                {filteredKosList.map((kos) => {
                  const selected = (mapFocusedKosId ?? filteredKosList[0]?.id) === kos.id;
                  return (
                    <div
                      key={kos.id}
                      onClick={() => setMapFocusedKosId(kos.id)}
                      className={`p-3.5 rounded-xl border bg-white cursor-pointer flex items-center justify-between gap-3 transition-colors ${
                        selected
                          ? 'border-[#4B3F35] ring-1 ring-[#4B3F35]/20'
                          : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#047857]">
                          Kos {kos.roomType} · Sisa {kos.availableRooms} kamar
                        </p>
                        <p className="font-display text-sm font-bold text-[#111827] truncate mt-0.5">
                          {kos.name}
                        </p>
                        <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
                          {formatRupiah(kos.priceInt)}/bln ·{' '}
                          {hasLiveGps
                            ? formatDistanceLabel(kos.distanceMeters)
                            : kos.distanceToCampus}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigate({ name: 'detail', kosId: kos.id });
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        Lihat Unit
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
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
        </section>
      </div>

      {/* Mobile Filter Drawer */}
      {showMobileFilter && (
        <div className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 lg:hidden">
          <div className="bg-white border border-[#E5E7EB] rounded-t-2xl sm:rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <h2 className="font-display text-base font-bold text-[#111827]">
                Filter Pencarian Kos
              </h2>
              <button
                type="button"
                onClick={() => setShowMobileFilter(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderFilterSections()}

            <div className="flex items-center gap-3 pt-3 border-t border-[#E5E7EB]">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2.5 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#4B5563]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowMobileFilter(false)}
                className="flex-1 py-2.5 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-sm font-bold"
              >
                Tampilkan ({filteredKosList.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
