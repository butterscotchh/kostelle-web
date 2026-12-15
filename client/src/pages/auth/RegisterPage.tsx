import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute, UserRole } from '../../types/kostelle';
import {
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validatePassword,
} from '../../utils/formatters';
import { KostelleLogoMark } from '../../components/SharedWidgets';

interface RegisterPageProps {
  initialRole: UserRole;
  onNavigate: (route: AppRoute) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  initialRole,
  onNavigate,
  onShowToast,
}) => {
  const { registerWithRole, pendingRentKosId, setPendingRentKosId } = useKostella();

  const [selectedRole, setSelectedRole] = useState<UserRole>(
    initialRole === 'OWNER' ? 'OWNER' : 'TENANT'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameErr = validateFullName(fullName);
    if (nameErr) {
      setFormError(nameErr);
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      setFormError(emailErr);
      return;
    }
    const passErr = validatePassword(password);
    if (passErr) {
      setFormError(passErr);
      return;
    }
    const confirmErr = validateConfirmPassword(password, confirmPassword);
    if (confirmErr) {
      setFormError(confirmErr);
      return;
    }

    const res = await registerWithRole(fullName, email, password, selectedRole, phoneNumber);
    if (!res.ok) {
      setFormError(res.message || 'Gagal membuat akun.');
      return;
    }

    onShowToast('Akun berhasil dibuat!', 'success');
    if (selectedRole === 'OWNER') {
      setPendingRentKosId(null);
      onNavigate({ name: 'ownerDashboard' });
    } else if (pendingRentKosId) {
      const targetId = pendingRentKosId;
      setPendingRentKosId(null);
      onNavigate({ name: 'application', kosId: targetId });
    } else {
      onNavigate({ name: 'search' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col justify-center py-8 px-4">
      <div className="max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'landing' })}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#6F5E4E] hover:text-[#534538] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </button>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <KostelleLogoMark size={38} />
            <div>
              <h1 className="text-xl font-extrabold text-[#1E293B]">Daftar Akun Kostelle</h1>
              <p className="text-xs text-[#64748B]">
                Buat akun baru sesuai peran Anda
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EFEAE4] mb-6">
            <button
              type="button"
              onClick={() => {
                setSelectedRole('TENANT');
                setFormError(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                selectedRole === 'TENANT'
                  ? 'bg-white text-[#1E293B] shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              Pencari Kos
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedRole('OWNER');
                setFormError(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                selectedRole === 'OWNER'
                  ? 'bg-white text-[#1E293B] shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              Pemilik Kos
            </button>
          </div>

          {formError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setFormError(null);
                }}
                placeholder="Contoh: Nadia Putri"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFormError(null);
                }}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Nomor WhatsApp (Opsional)
              </label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Konfirmasi Kata Sandi
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setFormError(null);
                }}
                placeholder="Ulangi kata sandi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-sm font-bold transition-colors mt-2"
            >
              Daftar sebagai {selectedRole === 'OWNER' ? 'Pemilik Kos' : 'Pencari Kos'}
            </button>
          </form>

          <p className="text-center text-xs text-[#64748B] mt-6">
            Sudah punya akun?{' '}
            <button
              type="button"
              onClick={() => onNavigate({ name: 'login', role: selectedRole })}
              className="font-bold text-[#6F5E4E] hover:underline"
            >
              Masuk di sini
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
