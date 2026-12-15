import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute, UserRole } from '../../types/kostelle';
import { KostelleLogoFull, KostelleLogoMark } from '../../components/SharedWidgets';
import { KosCard } from '../../components/KosCard';

interface LandingPageProps {
  onExploreAsGuest: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onExploreAsGuest,
  onNavigate,
}) => {
  const {
    kosList,
    setSearchQuery,
    setSearchFilters,
    enterAsGuestTenant,
    toggleFavorite,
  } = useKostella();

  const [heroQuery, setHeroQuery] = useState('');

  const goLogin = (role: UserRole) => onNavigate({ name: 'login', role });
  const goRegister = (role: UserRole) => onNavigate({ name: 'register', role });

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(heroQuery);
    onExploreAsGuest();
  };

  const handleQuickFilter = (type: string, underBudget = false) => {
    setSearchFilters((prev) => ({
      ...prev,
      selectedType: type,
      underBudget15: underBudget,
    }));
    onExploreAsGuest();
  };

  const handleSelectFeaturedKos = (kosId: number) => {
    enterAsGuestTenant();
    onNavigate({ name: 'detail', kosId });
  };

  const featuredKos = kosList.slice(0, 4);

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col text-[#111827]">
      {/* Storefront Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 shrink-0">
            <KostelleLogoMark size={36} />
            <span className="font-display text-[21px] font-extrabold tracking-tight text-[#4B3F35]">
              Kostelle
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#4B5563]">
            <button
              type="button"
              onClick={onExploreAsGuest}
              className="hover:text-[#111827] transition-colors whitespace-nowrap"
            >
              Pilihan Kos
            </button>
            <button
              type="button"
              onClick={() => goRegister('OWNER')}
              className="hover:text-[#111827] transition-colors whitespace-nowrap"
            >
              Kelola Properti Anda
            </button>
            <button
              type="button"
              onClick={() => goLogin('OWNER')}
              className="hover:text-[#111827] transition-colors whitespace-nowrap"
            >
              Portal Pemilik
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => goLogin('TENANT')}
              className="px-4 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F9FAFB] text-sm font-semibold text-[#111827] transition-colors whitespace-nowrap"
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => goRegister('TENANT')}
              className="px-4 py-2 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Daftar Gratis
            </button>
          </div>
        </div>
      </header>

      {/* Hero Storefront Section */}
      <section className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#047857]">
              <MapPin className="w-4 h-4 text-[#10B981]" />
              <span>Kawasan Sleman, Pogung &amp; Sekitar Kampus UGM</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-[#111827] tracking-tight leading-[1.12]">
              Sewa kamar kos terverifikasi dekat kampus, pengajuan hingga tagihan dalam satu layanan.
            </h1>

            <p className="text-base text-[#4B5563] leading-relaxed max-w-2xl">
              Tinjau tarif sewa kamar, fasilitas lengkap, estimasi biaya listrik, air, serta
              laundry, hingga jarak akurat menuju UGM sebelum mengajukan sewa secara daring.
            </p>

            {/* Tokopedia / Mamikos Style Search Input */}
            <form
              onSubmit={handleHeroSearch}
              className="flex flex-col sm:flex-row gap-2.5 max-w-2xl bg-[#F8F9FA] p-2 rounded-xl border border-[#E5E7EB]"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Cari nama kos, area Pogung, Sendowo, atau tipe kamar..."
                  className="w-full h-11 pl-10 pr-4 rounded-lg bg-white border border-[#E5E7EB] text-sm text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#4B3F35]"
                />
              </div>
              <button
                type="submit"
                className="h-11 px-6 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold transition-colors whitespace-nowrap flex items-center justify-center gap-2 shrink-0"
              >
                <span>Cari Kos</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Category Triggers */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#6B7280] font-medium mr-1">Pencarian populer:</span>
              <button
                type="button"
                onClick={() => handleQuickFilter('Putri')}
                className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#4B3F35] text-[#111827] font-semibold transition-colors"
              >
                Kos Putri
              </button>
              <button
                type="button"
                onClick={() => handleQuickFilter('Putra')}
                className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#4B3F35] text-[#111827] font-semibold transition-colors"
              >
                Kos Putra
              </button>
              <button
                type="button"
                onClick={() => handleQuickFilter('Campur')}
                className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#4B3F35] text-[#111827] font-semibold transition-colors"
              >
                Kos Campur
              </button>
              <button
                type="button"
                onClick={() => handleQuickFilter('Semua', true)}
                className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#4B3F35] text-[#111827] font-semibold transition-colors"
              >
                Budget ≤ Rp1,5 Jt
              </button>
            </div>
          </div>

          {/* Right Storefront Visual Collage */}
          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-4 items-stretch">
              <div className="bg-[#F8F9FA] border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between gap-4">
                <KostelleLogoFull size={76} />
                <div>
                  <p className="font-display text-sm font-bold text-[#111827]">
                    Layanan Sewa Kos Terkurasi
                  </p>
                  <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                    Seluruh rincian kamar, tagihan bulanan, dan bukti pembayaran tercatat sistematis.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-xs flex flex-col">
                <img
                  src="/images/kos1.jpg"
                  alt="Kos Cemara Residence"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[4/3] object-cover"
                />
                <div className="p-3.5">
                  <p className="text-[11px] font-semibold text-[#047857]">Siap Huni · Putri</p>
                  <p className="font-display text-sm font-bold text-[#111827] mt-0.5 truncate">
                    Kos Cemara Residence
                  </p>
                  <p className="font-display text-sm font-extrabold text-[#4B3F35] mt-1 tabular-nums">
                    Rp1.200.000 <span className="text-xs font-normal text-[#6B7280]">/bln</span>
                  </p>
                </div>
              </div>

              <div className="col-span-2 bg-[#4B3F35] text-white rounded-2xl p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#A7F3D0]">
                    BCA Virtual Account &amp; QRIS
                  </p>
                  <p className="font-display text-base font-bold mt-1">
                    Pembayaran sewa bulanan terhubung langsung ke catatan tagihan pengelola.
                  </p>
                </div>
                <ShieldCheck className="w-8 h-8 text-[#10B981] shrink-0" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Rental Units Section */}
      <section className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#111827] tracking-tight">
              Pilihan Kos Terkurasi
            </h2>
            <p className="text-sm text-[#6B7280] mt-1">
              Hunian sewa terverifikasi dengan rincian biaya operasional bulanan yang jelas
            </p>
          </div>
          <button
            type="button"
            onClick={onExploreAsGuest}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#047857] hover:text-[#065F46] whitespace-nowrap"
          >
            <span>Lihat Semua Pilihan ({kosList.length})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {featuredKos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredKos.map((kos) => (
              <KosCard
                key={kos.id}
                kos={kos}
                hasLiveGps={false}
                onSelect={handleSelectFeaturedKos}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-72 rounded-xl border border-[#E5E7EB] bg-white animate-pulse"
              />
            ))}
          </div>
        )}
      </section>

      {/* Value Pillars + Owner Partnership */}
      <section className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="space-y-2">
              <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
              <h3 className="font-display text-sm font-bold text-[#111827]">
                Rincian Biaya Jelas
              </h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Komponen tarif kamar, listrik, air, dan layanan laundry tercantum transparan sejak awal.
              </p>
            </div>
            <div className="space-y-2">
              <Sparkles className="w-5 h-5 text-[#4B3F35]" />
              <h3 className="font-display text-sm font-bold text-[#111827]">
                Pengajuan Sewa Daring
              </h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Lengkapi profil penyewa, unggah KTP, tentukan durasi tinggal, dan pantau persetujuan.
              </p>
            </div>
            <div className="space-y-2">
              <Building2 className="w-5 h-5 text-[#10B981]" />
              <h3 className="font-display text-sm font-bold text-[#111827]">
                Manajemen Hunian Terpadu
              </h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Kelola unit kamar, tinjau calon penghuni, dan verifikasi pembayaran QRIS maupun VA.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[#E5E7EB] lg:pl-8 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-extrabold text-[#111827]">
                Kelola Properti Kos Anda Secara Profesional
              </h3>
              <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                Daftarkan kamar kosong Anda dan kelola okupansi penghuni serta penagihan sewa dari satu dasbor.
              </p>
            </div>
            <button
              type="button"
              onClick={() => goRegister('OWNER')}
              className="px-5 py-2.5 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Daftar sebagai Pengelola Kos
            </button>
          </div>
        </div>
      </section>

      {/* Web Footer */}
      <footer className="mt-auto bg-white border-t border-[#E5E7EB]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <KostelleLogoMark size={30} />
            <span className="font-display text-base font-bold text-[#4B3F35]">Kostelle</span>
            <span className="text-xs text-[#6B7280]">
              · Layanan Sewa Kos &amp; Manajemen Hunian
            </span>
          </div>
          <div className="flex items-center gap-5 text-xs font-semibold text-[#6B7280]">
            <button
              type="button"
              onClick={onExploreAsGuest}
              className="hover:text-[#111827] transition-colors"
            >
              Pilihan Kos
            </button>
            <button
              type="button"
              onClick={() => goLogin('TENANT')}
              className="hover:text-[#111827] transition-colors"
            >
              Masuk Penyewa
            </button>
            <button
              type="button"
              onClick={() => goLogin('OWNER')}
              className="hover:text-[#111827] transition-colors"
            >
              Masuk Pengelola
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
