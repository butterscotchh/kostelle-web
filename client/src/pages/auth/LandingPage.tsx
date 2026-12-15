import React from 'react';
import { ArrowRight, Building2, CheckCircle2, MapPin, Search, ShieldCheck } from 'lucide-react';
import { AppRoute, UserRole } from '../../types/kostelle';
import { KostelleLogoMark } from '../../components/SharedWidgets';

interface LandingPageProps {
  onExploreAsGuest: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onExploreAsGuest,
  onNavigate,
}) => {
  const goLogin = (role: UserRole) => onNavigate({ name: 'login', role });
  const goRegisterOwner = () => onNavigate({ name: 'register', role: 'OWNER' });

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <KostelleLogoMark size={36} />
          <span className="text-xl font-extrabold tracking-tight text-[#1E293B]">
            Kostelle
          </span>
        </div>
        <button
          type="button"
          onClick={() => goLogin('TENANT')}
          className="px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-sm font-semibold text-[#1E293B] transition-colors whitespace-nowrap"
        >
          Masuk di sini
        </button>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#EFEAE4] text-[#534538] text-xs font-bold">
            <MapPin className="w-3.5 h-3.5" />
            <span>Area Sleman &amp; Sekitar Kampus UGM</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1E293B] tracking-tight leading-[1.15]">
            Cari kos nyaman, ajukan sewa, dan kelola tagihan dalam satu aplikasi.
          </h1>

          <p className="text-base text-[#64748B] leading-relaxed max-w-xl">
            Kostelle menghubungkan pencari kos dengan pemilik properti secara transparan—lengkap
            dengan rincian biaya bulanan, jarak GPS real-time, kontrak digital, serta pembayaran
            BCA Virtual Account dan QRIS.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={onExploreAsGuest}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-sm font-bold shadow-sm transition-colors whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span>Cari Kos Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={goRegisterOwner}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-[#6F5E4E] bg-white hover:bg-[#EFEAE4]/50 text-[#534538] text-sm font-bold transition-colors whitespace-nowrap"
            >
              <Building2 className="w-4 h-4" />
              <span>Daftar sebagai Pemilik Kos</span>
            </button>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-medium text-[#64748B]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>Biaya listrik, air &amp; laundry transparan</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#6F5E4E] shrink-0" />
              <span>Verifikasi pengajuan &amp; KTP digital</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#B7791F] shrink-0" />
              <span>Jarak akurat dari lokasi Anda</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          <div className="space-y-4">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
              <img
                src="/images/kos1.jpg"
                alt="Kos Cemara Residence"
                className="w-full aspect-[4/3] object-cover"
              />
              <div className="p-3.5">
                <p className="text-sm font-bold text-[#1E293B]">Kos Cemara Residence</p>
                <p className="text-xs text-[#64748B] mt-0.5">Putri · 800 m ke UGM</p>
                <p className="text-sm font-extrabold text-[#6F5E4E] mt-2 tabular-nums">
                  Rp1.200.000 /bulan
                </p>
              </div>
            </div>
            <div className="bg-[#EFEAE4] border border-[#E2E8F0] rounded-2xl p-4">
              <p className="text-xs font-semibold text-[#534538]">Portal Pemilik Kos</p>
              <p className="text-sm font-bold text-[#1E293B] mt-1">
                Pantau okupansi kamar &amp; tagihan bulanan otomatis
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-6">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm">
              <p className="text-xs font-semibold text-[#64748B]">Pembayaran Praktis</p>
              <p className="text-sm font-bold text-[#1E293B] mt-1">
                BCA Virtual Account &amp; QRIS Instan
              </p>
              <p className="text-xs text-[#10B981] font-semibold mt-2">
                Terhubung langsung ke status tagihan
              </p>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
              <img
                src="/images/kos3.jpeg"
                alt="Kos Melati Eksklusif"
                className="w-full aspect-[4/3] object-cover"
              />
              <div className="p-3.5">
                <p className="text-sm font-bold text-[#1E293B]">Kos Melati Eksklusif</p>
                <p className="text-xs text-[#64748B] mt-0.5">Putri · 650 m ke UGM</p>
                <p className="text-sm font-extrabold text-[#6F5E4E] mt-2 tabular-nums">
                  Rp1.450.000 /bulan
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
