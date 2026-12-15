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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E293B] tracking-tight">
            Akun Pencari Kos
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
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
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Akun</span>
          </button>
        )}
      </div>

      {/* Profile Header Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-[#EFEAE4] border border-[#E2E8F0] overflow-hidden flex items-center justify-center">
              {userSession.profileImageUri ? (
                <img
                  src={userSession.profileImageUri}
                  alt={userSession.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-2xl font-extrabold text-[#6F5E4E]">
                  {(userSession.fullName || 'T').charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            {userSession.isLoggedIn && (
              <label
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#6F5E4E] text-white flex items-center justify-center shadow cursor-pointer"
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

          <div>
            <h2 className="text-lg font-extrabold text-[#1E293B]">
              {userSession.isLoggedIn ? userSession.fullName : 'Tamu Kostelle'}
            </h2>
            <p className="text-xs text-[#64748B]">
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
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EFEAE4] hover:bg-[#E2D9CE] text-[#534538] text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Profil</span>
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'login', role: 'TENANT' })}
              className="px-4 py-2.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold"
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'register', role: 'TENANT' })}
              className="px-4 py-2.5 rounded-xl border border-[#6F5E4E] text-[#6F5E4E] text-xs font-bold"
            >
              Daftar Baru
            </button>
          </div>
        )}
      </div>

      {/* 3-Stat Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums">
            {favoriteKos.length}
          </p>
          <p className="text-xs font-semibold text-[#64748B] mt-0.5">Kos Favorit</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums">{appCount}</p>
          <p className="text-xs font-semibold text-[#64748B] mt-0.5">Pengajuan</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-[#6F5E4E] tabular-nums">
            {activeInvoiceCount}
          </p>
          <p className="text-xs font-semibold text-[#64748B] mt-0.5">Tagihan Aktif</p>
        </div>
      </div>

      {/* Personal Info Card (when logged in) */}
      {userSession.isLoggedIn && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#1E293B]">Informasi Pribadi</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-[#64748B]">
              <Phone className="w-4 h-4 text-[#6F5E4E] shrink-0" />
              <span>Telepon: {userSession.phoneNumber || '-'}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#64748B]">
              <MapPin className="w-4 h-4 text-[#6F5E4E] shrink-0" />
              <span>Domisili: {userSession.address || '-'}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#64748B]">
              <Briefcase className="w-4 h-4 text-[#6F5E4E] shrink-0" />
              <span>Kampus/Pekerjaan: {userSession.occupationOrBusiness || '-'}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#64748B]">
              <ShieldAlert className="w-4 h-4 text-[#6F5E4E] shrink-0" />
              <span>Kontak Darurat: {userSession.emergencyOrBankInfo || '-'}</span>
            </div>
          </div>
          {userSession.bio && (
            <p className="text-xs text-[#64748B] pt-2 border-t border-[#E2E8F0]">
              {userSession.bio}
            </p>
          )}
        </div>
      )}

      {/* Saved Favorites */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-red-600 fill-red-600" />
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">
            Kos Favorit Tersimpan
          </h2>
        </div>

        {favoriteKos.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center">
            <p className="text-sm font-bold text-[#1E293B]">Belum ada kos favorit</p>
            <p className="text-xs text-[#64748B] mt-1 mb-4">
              Ketuk ikon hati pada daftar kos untuk menyimpannya di sini.
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'search' })}
              className="px-4 py-2 rounded-xl bg-[#6F5E4E] text-white text-xs font-bold"
            >
              Jelajahi Kos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {favoriteKos.map((kos) => (
              <div
                key={kos.id}
                onClick={() => onNavigate({ name: 'detail', kosId: kos.id })}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-3.5 flex items-center gap-3.5 cursor-pointer hover:border-[#6F5E4E]/50 transition-colors"
              >
                <img
                  src={resolveKosImageSrc(kos.id, kos.imageRes, kos.imageUri)}
                  alt={kos.name}
                  className="w-20 h-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-[#1E293B] truncate">{kos.name}</h3>
                  <p className="text-xs text-[#64748B] truncate">{kos.address}</p>
                  <p className="text-xs font-extrabold text-[#6F5E4E] mt-1 tabular-nums">
                    {formatRupiah(kos.priceInt)} /bulan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(kos.id);
                  }}
                  className="p-2 rounded-xl text-[#64748B] hover:text-red-700 hover:bg-red-50"
                  aria-label="Hapus dari favorit"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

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
