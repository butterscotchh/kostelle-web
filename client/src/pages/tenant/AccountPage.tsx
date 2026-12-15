import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Camera,
  Edit3,
  Heart,
  LogOut,
  MapPin,
  Phone,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute } from '../../types/kostelle';
import { formatRupiah, resolveKosImageSrc } from '../../utils/formatters';
import { EditProfileModal } from '../../components/EditProfileModal';

interface AccountPageProps {
  onNavigate: (route: AppRoute) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  onNavigate,
  onShowToast,
}) => {
  const {
    userSession,
    kosList,
    applications,
    invoices,
    toggleFavorite,
    updateProfile,
    signOut,
  } = useKostella();

  const [showEditModal, setShowEditModal] = useState(false);

  const favoriteKos = useMemo(() => kosList.filter((k) => k.isFavorite), [kosList]);

  const userEmail = userSession.email.trim().toLowerCase();
  const appCount = useMemo(
    () => applications.filter((a) => a.email.trim().toLowerCase() === userEmail).length,
    [applications, userEmail]
  );
  const activeInvoiceCount = useMemo(
    () =>
      invoices.filter(
        (i) =>
          i.tenantEmail.trim().toLowerCase() === userEmail &&
          (i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi')
      ).length,
    [invoices, userEmail]
  );

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const res = await updateProfile({ profileImageUri: reader.result });
        onShowToast(res.message || 'Foto profil diperbarui.', res.ok ? 'success' : 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827] tracking-tight">
            Akun Pencari Kos
          </h1>
          <p className="text-sm text-[#6B7280] mt-0.5">
            Profil pribadi dan daftar kos favorit tersimpan
          </p>
        </div>
        {userSession.isLoggedIn && (
          <button
            type="button"
            onClick={() => {
              signOut();
              onNavigate({ name: 'landing' });
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] text-xs font-bold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Akun</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left Profile Column */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-xl bg-[#F4F2EE] border border-[#E5E7EB] overflow-hidden flex items-center justify-center">
                  {userSession.profileImageUri ? (
                    <img
                      src={userSession.profileImageUri}
                      alt={userSession.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-2xl font-extrabold text-[#4B3F35]">
                      {(userSession.fullName || 'T').charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                {userSession.isLoggedIn && (
                  <label
                    className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#4B3F35] text-white flex items-center justify-center shadow cursor-pointer"
                    title="Ubah foto profil"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="min-w-0">
                <h2 className="font-display text-lg font-extrabold text-[#111827] truncate">
                  {userSession.isLoggedIn ? userSession.fullName : 'Tamu Kostelle'}
                </h2>
                <p className="text-xs text-[#6B7280] truncate">
                  {userSession.isLoggedIn
                    ? userSession.email
                    : 'Mode Tamu — Masuk untuk mengakses pengajuan & tagihan'}
                </p>
              </div>
            </div>

            {userSession.isLoggedIn ? (
              <button
                type="button"
                onClick={() => setShowEditModal(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F4F2EE] hover:bg-[#EAE5DD] text-[#4B3F35] text-xs font-bold transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profil Penyewa</span>
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'login', role: 'TENANT' })}
                  className="flex-1 py-2.5 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-bold"
                >
                  Masuk Akun
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'register', role: 'TENANT' })}
                  className="flex-1 py-2.5 rounded-lg border border-[#D1D5DB] text-[#111827] text-xs font-bold"
                >
                  Daftar Baru
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#E5E7EB] text-center">
              <div>
                <p className="font-display text-xl font-extrabold text-[#111827] tabular-nums">
                  {favoriteKos.length}
                </p>
                <p className="text-[11px] font-medium text-[#6B7280]">Favorit</p>
              </div>
              <div className="border-x border-[#E5E7EB]">
                <p className="font-display text-xl font-extrabold text-[#111827] tabular-nums">
                  {appCount}
                </p>
                <p className="text-[11px] font-medium text-[#6B7280]">Pengajuan</p>
              </div>
              <div>
                <p className="font-display text-xl font-extrabold text-[#047857] tabular-nums">
                  {activeInvoiceCount}
                </p>
                <p className="text-[11px] font-medium text-[#6B7280]">Tagihan Aktif</p>
              </div>
            </div>
          </div>

          {userSession.isLoggedIn && (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#111827]">Informasi Pribadi</h3>
              <div className="space-y-2.5 text-xs text-[#4B5563]">
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#4B3F35] shrink-0" />
                  <span>Telepon: {userSession.phoneNumber || '-'}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#4B3F35] shrink-0" />
                  <span>Domisili: {userSession.address || '-'}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Briefcase className="w-4 h-4 text-[#4B3F35] shrink-0" />
                  <span>Kampus/Pekerjaan: {userSession.occupationOrBusiness || '-'}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-[#4B3F35] shrink-0" />
                  <span>Kontak Darurat: {userSession.emergencyOrBankInfo || '-'}</span>
                </div>
              </div>
              {userSession.bio && (
                <p className="text-xs text-[#6B7280] pt-3 border-t border-[#E5E7EB]">
                  {userSession.bio}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right Favorites Column */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#DC2626] fill-[#DC2626]" />
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#6B7280]">
              Kos Favorit Tersimpan
            </h2>
          </div>

          {favoriteKos.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center">
              <p className="font-display text-sm font-bold text-[#111827]">
                Belum ada kos favorit
              </p>
              <p className="text-xs text-[#6B7280] mt-1 mb-5">
                Ketuk ikon hati pada daftar pilihan kos untuk menyimpannya di sini.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'search' })}
                className="px-4 py-2 rounded-lg bg-[#4B3F35] text-white text-xs font-bold"
              >
                Jelajahi Pilihan Kos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {favoriteKos.map((kos) => (
                <div
                  key={kos.id}
                  onClick={() => onNavigate({ name: 'detail', kosId: kos.id })}
                  className="bg-white border border-[#E5E7EB] rounded-xl p-3.5 flex items-center gap-3.5 cursor-pointer hover:border-[#4B3F35]/50 transition-colors"
                >
                  <img
                    src={resolveKosImageSrc(kos.id, kos.imageRes, kos.imageUri)}
                    alt={kos.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-16 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-bold text-[#111827] truncate">
                      {kos.name}
                    </h3>
                    <p className="text-xs text-[#6B7280] truncate">{kos.address}</p>
                    <p className="font-display text-xs font-extrabold text-[#4B3F35] mt-1 tabular-nums">
                      {formatRupiah(kos.priceInt)} /bln
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(kos.id);
                    }}
                    className="p-2 rounded-lg text-[#6B7280] hover:text-[#B91C1C] hover:bg-[#FEF2F2]"
                    aria-label="Hapus dari favorit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <EditProfileModal
        isOpen={showEditModal}
        role="TENANT"
        session={userSession}
        onClose={() => setShowEditModal(false)}
        onSave={async (updates) => {
          const res = await updateProfile(updates);
          onShowToast(res.message || 'Profil disimpan.', res.ok ? 'success' : 'error');
        }}
      />
    </div>
  );
};
