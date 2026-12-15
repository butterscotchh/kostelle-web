import React, { useState } from 'react';
import { Camera, X } from 'lucide-react';
import { UserRole, UserSession } from '../types/kostelle';
import { validateFullName } from '../utils/formatters';

interface EditProfileModalProps {
  isOpen: boolean;
  role: UserRole;
  session: UserSession;
  onClose: () => void;
  onSave: (updates: Partial<UserSession>) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  role,
  session,
  onClose,
  onSave,
}) => {
  const [fullName, setFullName] = useState(session.fullName);
  const [phoneNumber, setPhoneNumber] = useState(session.phoneNumber);
  const [address, setAddress] = useState(session.address);
  const [occupationOrBusiness, setOccupationOrBusiness] = useState(session.occupationOrBusiness);
  const [emergencyOrBankInfo, setEmergencyOrBankInfo] = useState(session.emergencyOrBankInfo);
  const [bio, setBio] = useState(session.bio);
  const [profileImageUri, setProfileImageUri] = useState(session.profileImageUri);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isOwner = role === 'OWNER';

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfileImageUri(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nameErr = validateFullName(fullName);
    if (nameErr) {
      setError(nameErr);
      return;
    }
    onSave({
      fullName: fullName.trim(),
      phoneNumber: phoneNumber.trim(),
      address: address.trim(),
      occupationOrBusiness: occupationOrBusiness.trim(),
      emergencyOrBankInfo: emergencyOrBankInfo.trim(),
      bio: bio.trim(),
      profileImageUri,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#111827]">
            {isOwner ? 'Ubah Profil Pemilik' : 'Ubah Profil Pencari Kos'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-[#F4F2EE] overflow-hidden flex items-center justify-center shrink-0 border border-[#E5E7EB]">
              {profileImageUri ? (
                <img
                  src={profileImageUri}
                  alt="Foto profil"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display text-xl font-extrabold text-[#4B3F35]">
                  {(fullName || 'K').charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827] cursor-pointer">
                <Camera className="w-4 h-4 text-[#4B3F35]" />
                <span>Ganti Foto Profil</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </label>
              <p className="text-xs text-[#6B7280] mt-1">Format JPG/PNG dari perangkat Anda.</p>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              Nama Lengkap
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setError(null);
              }}
              className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              Nomor WhatsApp / Telepon
            </label>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              {isOwner ? 'Alamat Pengelola' : 'Domisili / Alamat'}
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Sleman, Yogyakarta"
              className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              {isOwner ? 'Nama Usaha / Properti' : 'Kampus / Pekerjaan'}
            </label>
            <input
              type="text"
              value={occupationOrBusiness}
              onChange={(e) => setOccupationOrBusiness(e.target.value)}
              placeholder={isOwner ? 'Kostelle Properti' : 'Mahasiswa UGM'}
              className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              {isOwner ? 'Rekening Pencairan' : 'Kontak Darurat'}
            </label>
            <input
              type="text"
              value={emergencyOrBankInfo}
              onChange={(e) => setEmergencyOrBankInfo(e.target.value)}
              placeholder={isOwner ? 'BCA 8808012345' : 'Ibu Sari · 0812xxxx'}
              className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              {isOwner ? 'Catatan Mitra' : 'Bio Singkat'}
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#4B5563] hover:bg-[#F9FAFB]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-bold"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
