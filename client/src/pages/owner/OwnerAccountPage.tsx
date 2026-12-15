import React, { useMemo, useState } from 'react';
import {
  Building2,
  Camera,
  CreditCard,
  Edit3,
  LogOut,
  MapPin,
  Phone,
} from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute } from '../../types/kostelle';
import { formatRupiah, isPendingApplicationStatus } from '../../utils/formatters';
import { EditProfileModal } from '../../components/EditProfileModal';

interface OwnerAccountPageProps {
  onNavigate: (route: AppRoute) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const OwnerAccountPage: React.FC<OwnerAccountPageProps> = ({
  onNavigate,
  onShowToast,
}) => {
  const {
    userSession,
    kosList,
    roomUnits,
    applications,
    invoices,
    updateProfile,
    signOut,
  } = useKostella();

  const [showEditModal, setShowEditModal] = useState(false);

  const activeRoomsCount = useMemo(
    () => roomUnits.filter((r) => !r.isDeleted).length,
    [roomUnits]
  );

  const pendingAppsCount = useMemo(
    () => applications.filter((a) => isPendingApplicationStatus(a.status)).length,
    [applications]
  );

  const totalVerifiedRevenue = useMemo(
    () =>
      invoices
        .filter((i) => i.status === 'Lunas')
        .reduce((sum, i) => sum + i.totalAmount, 0),
    [invoices]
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
            Akun Pemilik Kos
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Profil pengelola properti dan informasi pencairan dana
          </p>
        </div>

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
      </div>

      {/* Owner Profile Card */}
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
                  {(userSession.fullName || 'P').charAt(0).toUpperCase()}
                </span>
              )}
            </div>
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
          </div>

          <div>
            <h2 className="text-lg font-extrabold text-[#1E293B]">
              {userSession.fullName || 'Mitra Pemilik'}
            </h2>
            <p className="text-xs text-[#64748B]">{userSession.email}</p>
            <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-[#EFEAE4] text-[#534538] text-[11px] font-bold">
              Mitra Terverifikasi
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowEditModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EFEAE4] hover:bg-[#E2D9CE] text-[#534538] text-xs font-bold transition-colors whitespace-nowrap"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Profil</span>
        </button>
      </div>

      {/* 3-Stat Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums">
            {kosList.length}
          </p>
          <p className="text-xs font-semibold text-[#64748B] mt-0.5">Properti Kos</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums">
            {activeRoomsCount}
          </p>
          <p className="text-xs font-semibold text-[#64748B] mt-0.5">Total Kamar</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-[#B7791F] tabular-nums">
            {pendingAppsCount}
          </p>
          <p className="text-xs font-semibold text-[#64748B] mt-0.5">Menunggu ACC</p>
        </div>
      </div>

      {/* Manager Info Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#1E293B]">Profil Pengelola</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-[#64748B]">
            <Phone className="w-4 h-4 text-[#6F5E4E] shrink-0" />
            <span>Telepon: {userSession.phoneNumber || '-'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-[#64748B]">
            <MapPin className="w-4 h-4 text-[#6F5E4E] shrink-0" />
            <span>Alamat Pengelola: {userSession.address || '-'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-[#64748B]">
            <Building2 className="w-4 h-4 text-[#6F5E4E] shrink-0" />
            <span>Nama Usaha: {userSession.occupationOrBusiness || '-'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-[#64748B]">
            <CreditCard className="w-4 h-4 text-[#6F5E4E] shrink-0" />
            <span>Rekening Pencairan: {userSession.emergencyOrBankInfo || '-'}</span>
          </div>
        </div>
        {userSession.bio && (
          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            {userSession.bio}
          </p>
        )}
      </div>

      {/* Partnership Revenue Summary */}
      <div className="bg-[#EFEAE4] border border-[#E2E8F0] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#534538]">
            Ringkasan Kemitraan Kostelle
          </p>
          <p className="text-lg font-extrabold text-[#1E293B] mt-0.5 tabular-nums">
            Total Pemasukan Terverifikasi: {formatRupiah(totalVerifiedRevenue)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'ownerDashboard' })}
          className="px-4 py-2 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold"
        >
          Ke Beranda Mitra
        </button>
      </div>

      <EditProfileModal
        isOpen={showEditModal}
        role="OWNER"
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
