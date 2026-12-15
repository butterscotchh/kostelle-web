import React, { useMemo, useState } from 'react';
import {
  Building2,
  Camera,
  CheckCircle2,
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
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827] tracking-tight">
            Akun Pemilik Kos
          </h1>
          <p className="text-sm text-[#6B7280] mt-0.5">
            Profil pengelola properti dan informasi rekening pencairan dana
          </p>
        </div>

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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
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
                    {(userSession.fullName || 'P').charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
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
            </div>

            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold text-[#111827] truncate">
                {userSession.fullName || 'Mitra Pemilik'}
              </h2>
              <p className="text-xs text-[#6B7280] truncate">{userSession.email}</p>
              <span className="inline-flex items-center gap-1 mt-1 text-xs font-semibold text-[#047857]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                Mitra Terverifikasi
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowEditModal(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F4F2EE] hover:bg-[#EAE5DD] text-[#4B3F35] text-xs font-bold transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Profil Pengelola</span>
          </button>

          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#E5E7EB] text-center">
            <div>
              <p className="font-display text-xl font-extrabold text-[#111827] tabular-nums">
                {kosList.length}
              </p>
              <p className="text-[11px] font-medium text-[#6B7280]">Properti</p>
            </div>
            <div className="border-x border-[#E5E7EB]">
              <p className="font-display text-xl font-extrabold text-[#111827] tabular-nums">
                {activeRoomsCount}
              </p>
              <p className="text-[11px] font-medium text-[#6B7280]">Unit Kamar</p>
            </div>
            <div>
              <p className="font-display text-xl font-extrabold text-[#B45309] tabular-nums">
                {pendingAppsCount}
              </p>
              <p className="text-[11px] font-medium text-[#6B7280]">Menunggu Persetujuan</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#111827]">
              Detail Pengelola &amp; Pencairan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#4B5563]">
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#4B3F35] shrink-0" />
                <span>Telepon: {userSession.phoneNumber || '-'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#4B3F35] shrink-0" />
                <span>Alamat: {userSession.address || '-'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-[#4B3F35] shrink-0" />
                <span>Usaha: {userSession.occupationOrBusiness || '-'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-4 h-4 text-[#4B3F35] shrink-0" />
                <span>Rekening: {userSession.emergencyOrBankInfo || '-'}</span>
              </div>
            </div>
            {userSession.bio && (
              <p className="text-xs text-[#6B7280] pt-3 border-t border-[#E5E7EB]">
                {userSession.bio}
              </p>
            )}
          </div>

          <div className="bg-[#4B3F35] text-white rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#A7F3D0]">
                Ringkasan Kemitraan Kostelle
              </p>
              <p className="font-display text-xl font-extrabold mt-1 tabular-nums">
                Total Pemasukan Terverifikasi: {formatRupiah(totalVerifiedRevenue)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'ownerDashboard' })}
              className="px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold whitespace-nowrap"
            >
              Ke Ringkasan Properti
            </button>
          </div>
        </div>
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
