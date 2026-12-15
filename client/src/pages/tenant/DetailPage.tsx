import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Crosshair,
  Expand,
  Heart,
  MapPin,
  Star,
  X,
} from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute } from '../../types/kostelle';
import {
  formatRupiah,
  getKosTotalWithLaundry,
  resolveKosImageSrc,
} from '../../utils/formatters';
import { formatDistanceLabel } from '../../utils/location';
import { TenantBreadcrumb } from '../../components/AppNavigation';
import { KosMapView } from '../../components/KosMapView';
import { StatusBadge } from '../../components/SharedWidgets';

interface DetailPageProps {
  kosId: number;
  onNavigate: (route: AppRoute) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const DetailPage: React.FC<DetailPageProps> = ({
  kosId,
  onNavigate,
  onShowToast,
}) => {
  const {
    getKosById,
    toggleFavorite,
    userSession,
    gpsState,
    refreshUserLocation,
    hasPendingApplicationForCurrentUser,
    setPendingRentKosId,
  } = useKostella();

  const kos = getKosById(kosId);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [showExpandedMap, setShowExpandedMap] = useState(false);
  const [showGuestPrompt, setShowGuestPrompt] = useState(false);

  const galleryImages = useMemo(() => {
    if (!kos) return [];
    const primary = resolveKosImageSrc(kos.id, kos.imageRes, kos.imageUri);
    const extras = ['/images/kos1.jpg', '/images/kos2.jpg', '/images/kos3.jpeg', '/images/kos4.png'];
    return [primary, ...extras.filter((src) => src !== primary)].slice(0, 4);
  }, [kos]);

  if (!kos) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="text-base font-bold text-[#1E293B]">Data kos tidak ditemukan.</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'search' })}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#6F5E4E] text-white text-sm font-semibold"
        >
          Kembali ke Pencarian
        </button>
      </div>
    );
  }

  const totalWithLaundry = getKosTotalWithLaundry(kos);
  const isFull = kos.availableRooms <= 0;
  const isGuestOrLoggedOut = userSession.isGuest || !userSession.isLoggedIn;

  const handleCopyInfo = async () => {
    const summary = `${kos.name} (${kos.roomType})\nAlamat: ${kos.address}\nHarga Sewa: ${formatRupiah(
      kos.priceInt
    )}/bulan (Total estimasi dgn listrik, air, laundry: ${formatRupiah(
      totalWithLaundry
    )}/bulan)\nKamar tersedia: ${kos.availableRooms}/${kos.totalRooms}`;
    try {
      await navigator.clipboard.writeText(summary);
      onShowToast('Info kos berhasil disalin ke clipboard.', 'success');
    } catch {
      onShowToast('Info kos siap disalin.', 'info');
    }
  };

  const handleRentClick = () => {
    if (isGuestOrLoggedOut) {
      setShowGuestPrompt(true);
      return;
    }
    if (hasPendingApplicationForCurrentUser) {
      onShowToast(
        'Anda masih memiliki pengajuan sewa berstatus Pending. Selesaikan atau batalkan terlebih dahulu.',
        'error'
      );
      return;
    }
    if (isFull) {
      onShowToast('Maaf, semua kamar di kos ini sedang penuh.', 'error');
      return;
    }
    onNavigate({ name: 'application', kosId: kos.id });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-12">
      <TenantBreadcrumb
        stepLabel="Detail Kos"
        onBack={() => onNavigate({ name: 'search' })}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Gallery, details, facilities, map */}
        <div className="lg:col-span-7 space-y-6">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#EFEAE4] border border-[#E2E8F0]">
              <img
                src={galleryImages[activePhotoIndex] || galleryImages[0]}
                alt={kos.name}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => toggleFavorite(kos.id)}
                aria-label="Simpan favorit"
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 border border-[#E2E8F0] flex items-center justify-center shadow-sm"
              >
                <Heart
                  className={`w-5 h-5 ${
                    kos.isFavorite ? 'fill-red-600 text-red-600' : 'text-[#64748B]'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {galleryImages.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  className={`aspect-[16/10] rounded-xl overflow-hidden border-2 transition-all ${
                    activePhotoIndex === idx
                      ? 'border-[#6F5E4E] opacity-100'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Title & Meta */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge
                  status={isFull ? 'Penuh' : `Tersedia ${kos.availableRooms} Kamar`}
                />
                <span className="text-xs font-bold text-[#6F5E4E] bg-[#EFEAE4] px-2.5 py-0.5 rounded-md">
                  Kos {kos.roomType}
                </span>
              </div>

              <div className="inline-flex items-center gap-1 text-sm font-bold text-[#1E293B] tabular-nums">
                <Star className="w-4 h-4 fill-[#B7791F] text-[#B7791F]" />
                <span>{kos.rating.toFixed(1)}</span>
                <span className="text-xs font-normal text-[#64748B]">
                  ({kos.reviewCount} ulasan)
                </span>
              </div>
            </div>

            <h1 className="text-2xl font-extrabold text-[#1E293B]">{kos.name}</h1>

            <p className="text-sm text-[#64748B] flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#6F5E4E] shrink-0 mt-0.5" />
              <span>{kos.address}</span>
            </p>

            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyInfo}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#1E293B] transition-colors"
              >
                <Copy className="w-3.5 h-3.5 text-[#6F5E4E]" />
                <span>Salin Info Kos</span>
              </button>
            </div>
          </div>

          {/* Facilities */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
            <h2 className="text-base font-bold text-[#1E293B] mb-3">Fasilitas Kamar &amp; Umum</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {kos.facilities.map((facility) => (
                <div
                  key={facility}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F9FAFB] border border-[#E2E8F0] text-xs font-semibold text-[#1E293B]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>{facility}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Distance & Map */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1E293B]">Lokasi &amp; Jarak Kampus</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {kos.distanceToCampus}
                  {gpsState.status === 'ready' &&
                    ` · ${formatDistanceLabel(kos.distanceMeters)} dari titik kampus UGM`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={refreshUserLocation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#1E293B]"
                >
                  <Crosshair className="w-3.5 h-3.5 text-[#6F5E4E]" />
                  <span>Cek Jarak UGM</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowExpandedMap(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#1E293B]"
                >
                  <Expand className="w-3.5 h-3.5 text-[#6F5E4E]" />
                  <span>Perluas Peta</span>
                </button>
              </div>
            </div>

            <KosMapView
              kosList={[kos]}
              selectedKosId={kos.id}
              userCoordinates={gpsState.status === 'ready' ? gpsState.coordinates : undefined}
              heightClass="h-64"
            />
          </div>
        </div>

        {/* Right column: Sticky Fee Breakdown & CTA */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#64748B]">Harga Sewa Kamar</p>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-extrabold text-[#1E293B] tabular-nums">
                  {formatRupiah(kos.priceInt)}
                </span>
                <span className="text-sm text-[#64748B]">/bulan</span>
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-4 space-y-2.5 text-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                Rincian Estimasi Bulanan
              </p>
              <div className="flex justify-between text-[#64748B]">
                <span>Sewa kamar</span>
                <span className="font-semibold text-[#1E293B] tabular-nums">
                  {formatRupiah(kos.priceInt)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Listrik</span>
                <span className="font-semibold text-[#1E293B] tabular-nums">
                  {formatRupiah(kos.electricityFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Air</span>
                <span className="font-semibold text-[#1E293B] tabular-nums">
                  {formatRupiah(kos.waterFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Laundry (5 kg)</span>
                <span className="font-semibold text-[#1E293B] tabular-nums">
                  {formatRupiah(kos.laundryFee)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E2E8F0] flex justify-between items-baseline">
                <span className="font-bold text-[#1E293B]">Total Estimasi / Bulan</span>
                <span className="text-lg font-extrabold text-[#6F5E4E] tabular-nums">
                  {formatRupiah(totalWithLaundry)}
                </span>
              </div>
            </div>

            {hasPendingApplicationForCurrentUser && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                <p className="font-semibold">
                  Anda memiliki pengajuan sewa yang masih berstatus Pending.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'rentalStatus' })}
                  className="font-bold text-[#6F5E4E] underline"
                >
                  Lihat Status Sewa →
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleRentClick}
              disabled={isFull || (!isGuestOrLoggedOut && hasPendingApplicationForCurrentUser)}
              className="w-full py-3.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-bold transition-colors shadow-xs"
            >
              {isFull ? 'Kamar Penuh' : 'Ajukan Sewa Sekarang'}
            </button>

            <p className="text-xs text-[#64748B] text-center">
              Kamar tersisa <strong className="text-[#1E293B]">{kos.availableRooms}</strong> dari{' '}
              <strong className="text-[#1E293B]">{kos.totalRooms}</strong> unit. Pembayaran
              dilakukan setelah pemilik menyetujui pengajuan Anda.
            </p>
          </div>
        </div>
      </div>

      {/* Expanded Map Modal */}
      {showExpandedMap && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-3xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1E293B]">Lokasi {kos.name}</h3>
              <button
                type="button"
                onClick={() => setShowExpandedMap(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <KosMapView
              kosList={[kos]}
              selectedKosId={kos.id}
              userCoordinates={gpsState.status === 'ready' ? gpsState.coordinates : undefined}
              heightClass="h-96"
            />
          </div>
        </div>
      )}

      {/* Guest Auth Prompt Modal */}
      {showGuestPrompt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#1E293B]">Masuk untuk Mengajukan Sewa</h3>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Untuk mengajukan sewa kamar di <strong>{kos.name}</strong>, silakan masuk atau
              daftar sebagai Pencari Kos terlebih dahulu. Anda akan langsung diarahkan kembali ke
              formulir pengajuan.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPendingRentKosId(kos.id);
                  setShowGuestPrompt(false);
                  onNavigate({ name: 'login', role: 'TENANT' });
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-sm font-bold"
              >
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingRentKosId(kos.id);
                  setShowGuestPrompt(false);
                  onNavigate({ name: 'register', role: 'TENANT' });
                }}
                className="flex-1 py-2.5 rounded-xl border border-[#6F5E4E] text-[#6F5E4E] text-sm font-bold"
              >
                Daftar Baru
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowGuestPrompt(false)}
              className="w-full py-2 text-xs font-semibold text-[#64748B] hover:text-[#1E293B]"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
