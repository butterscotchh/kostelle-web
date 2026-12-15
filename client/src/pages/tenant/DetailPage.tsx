import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Crosshair,
  Expand,
  Heart,
  MapPin,
  ShieldCheck,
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
        <p className="font-display text-lg font-bold text-[#111827]">Data kos tidak ditemukan.</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'search' })}
          className="mt-4 px-5 py-2.5 rounded-lg bg-[#4B3F35] text-white text-sm font-semibold"
        >
          Kembali ke Daftar Kos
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
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:pb-14">
      <TenantBreadcrumb
        stepLabel="Detail Properti Kos"
        onBack={() => onNavigate({ name: 'search' })}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left PDP Content Column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* Photo Gallery */}
          <div className="space-y-3">
            <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-[#F4F2EE] border border-[#E5E7EB]">
              <img
                src={galleryImages[activePhotoIndex] || galleryImages[0]}
                alt={kos.name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/images/kos1.jpg';
                }}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => toggleFavorite(kos.id)}
                aria-label="Simpan favorit"
                className="absolute top-3.5 right-3.5 w-10 h-10 rounded-full bg-white/95 hover:bg-white border border-[#E5E7EB] flex items-center justify-center shadow-sm transition-colors"
              >
                <Heart
                  className={`w-5 h-5 ${
                    kos.isFavorite ? 'fill-[#DC2626] text-[#DC2626]' : 'text-[#4B5563]'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {galleryImages.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  className={`aspect-[16/10] rounded-lg overflow-hidden border-2 transition-all ${
                    activePhotoIndex === idx
                      ? 'border-[#4B3F35] opacity-100'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={src}
                    alt={`${kos.name} foto ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Primary Property Heading & Unboxed Meta */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="text-[#4B3F35]">Kos {kos.roomType}</span>
                <span className="text-[#D1D5DB]">·</span>
                <span className={isFull ? 'text-[#B91C1C]' : 'text-[#047857]'}>
                  {isFull
                    ? 'Kamar Penuh'
                    : `Tersedia ${kos.availableRooms} dari ${kos.totalRooms} kamar`}
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#111827] tabular-nums">
                <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
                <span>{kos.rating.toFixed(1)}</span>
                <span className="text-xs font-normal text-[#6B7280]">
                  ({kos.reviewCount} ulasan)
                </span>
              </div>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              {kos.name}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#F3F4F6]">
              <p className="text-sm text-[#4B5563] flex items-start gap-2 pt-2">
                <MapPin className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <span>{kos.address}</span>
              </p>

              <button
                type="button"
                onClick={handleCopyInfo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827] transition-colors mt-2"
              >
                <Copy className="w-3.5 h-3.5 text-[#4B3F35]" />
                <span>Salin Info</span>
              </button>
            </div>
          </div>

          {/* Facilities Table (Unboxed clean grid without nested bordered cards) */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
            <h2 className="font-display text-lg font-bold text-[#111827] mb-4">
              Fasilitas Kamar &amp; Area Umum
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3.5 gap-x-4">
              {kos.facilities.map((facility) => (
                <div
                  key={facility}
                  className="flex items-center gap-2.5 text-sm font-medium text-[#111827]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>{facility}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Location & Map Section */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111827]">
                  Lokasi &amp; Akses Kampus
                </h2>
                <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
                  {kos.distanceToCampus}
                  {gpsState.status === 'ready' &&
                    ` · ${formatDistanceLabel(kos.distanceMeters)} dari titik kampus UGM`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={refreshUserLocation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827]"
                >
                  <Crosshair className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>Cek Jarak UGM</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowExpandedMap(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827]"
                >
                  <Expand className="w-3.5 h-3.5 text-[#4B3F35]" />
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

        {/* Right Sticky Booking & Fee Module */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-xs space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#6B7280]">Harga Sewa Kamar</p>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="font-display text-3xl font-extrabold text-[#111827] tabular-nums">
                  {formatRupiah(kos.priceInt)}
                </span>
                <span className="text-sm text-[#6B7280]">/bulan</span>
              </div>
            </div>

            <div className="border-t border-[#E5E7EB] pt-4 space-y-2.5 text-sm">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                Rincian Estimasi Biaya Bulanan
              </p>
              <div className="flex justify-between text-[#4B5563]">
                <span>Sewa kamar</span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {formatRupiah(kos.priceInt)}
                </span>
              </div>
              <div className="flex justify-between text-[#4B5563]">
                <span>Listrik</span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {formatRupiah(kos.electricityFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#4B5563]">
                <span>Air</span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {formatRupiah(kos.waterFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#4B5563]">
                <span>Laundry (5 kg)</span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {formatRupiah(kos.laundryFee)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E5E7EB] flex justify-between items-baseline">
                <span className="font-bold text-[#111827]">Total Estimasi / Bulan</span>
                <span className="font-display text-lg font-extrabold text-[#4B3F35] tabular-nums">
                  {formatRupiah(totalWithLaundry)}
                </span>
              </div>
            </div>

            {hasPendingApplicationForCurrentUser && (
              <div className="p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] space-y-1.5">
                <p className="font-semibold">
                  Anda memiliki pengajuan sewa yang masih berstatus Pending.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'rentalStatus' })}
                  className="font-bold text-[#4B3F35] underline"
                >
                  Lihat Status Sewa →
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleRentClick}
              disabled={isFull || (!isGuestOrLoggedOut && hasPendingApplicationForCurrentUser)}
              className="w-full h-12 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:bg-[#D1D5DB] disabled:cursor-not-allowed text-white text-sm font-bold transition-colors"
            >
              {isFull ? 'Kamar Penuh' : 'Ajukan Sewa Sekarang'}
            </button>

            <div className="flex items-start gap-2 text-xs text-[#6B7280] pt-1">
              <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>
                Pembayaran sewa dilakukan setelah pengelola kos menyetujui pengajuan kamar Anda.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom CTA */}
      <div className="lg:hidden fixed bottom-14 inset-x-0 z-30 bg-white border-t border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-[#6B7280]">Estimasi total /bln</p>
          <p className="font-display text-base font-extrabold text-[#111827] tabular-nums">
            {formatRupiah(totalWithLaundry)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRentClick}
          disabled={isFull || (!isGuestOrLoggedOut && hasPendingApplicationForCurrentUser)}
          className="px-5 h-10 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:bg-[#D1D5DB] text-white text-xs font-bold whitespace-nowrap"
        >
          {isFull ? 'Penuh' : 'Ajukan Sewa'}
        </button>
      </div>

      {showExpandedMap && (
        <div className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-3xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#111827]">
                Lokasi {kos.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowExpandedMap(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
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

      {showGuestPrompt && (
        <div className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4">
            <h3 className="font-display text-lg font-bold text-[#111827]">
              Masuk untuk Melanjutkan Pengajuan
            </h3>
            <p className="text-sm text-[#4B5563] leading-relaxed">
              Untuk mengajukan sewa kamar di <strong>{kos.name}</strong>, silakan masuk atau
              daftar sebagai Pencari Kos terlebih dahulu. Anda akan langsung diarahkan kembali ke
              formulir pengajuan sewa.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPendingRentKosId(kos.id);
                  setShowGuestPrompt(false);
                  onNavigate({ name: 'login', role: 'TENANT' });
                }}
                className="flex-1 py-2.5 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-sm font-bold"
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
                className="flex-1 py-2.5 rounded-lg border border-[#D1D5DB] text-[#111827] hover:bg-[#F9FAFB] text-sm font-bold"
              >
                Daftar Baru
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowGuestPrompt(false)}
              className="w-full py-2 text-xs font-semibold text-[#6B7280] hover:text-[#111827]"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
