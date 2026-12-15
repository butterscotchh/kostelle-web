import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute, UserRole } from '../../types/kostelle';
import {
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validatePassword,
} from '../../utils/formatters';
import { KostelleLogoFull, KostelleLogoMark } from '../../components/SharedWidgets';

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
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      <header className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'landing' })}
            className="flex items-center gap-2.5"
          >
            <KostelleLogoMark size={34} />
            <span className="font-display text-xl font-extrabold tracking-tight text-[#4B3F35]">
              Kostelle
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'landing' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4B5563] hover:text-[#111827]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Beranda</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1060px] w-full mx-auto px-4 sm:px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="hidden lg:flex lg:col-span-5 flex-col gap-6 pr-4">
          <KostelleLogoFull size={92} />
          <div>
            <h2 className="font-display text-3xl font-extrabold text-[#111827] tracking-tight leading-tight">
              Mulai pengajuan sewa atau kelola hunian kos dalam beberapa menit.
            </h2>
            <p className="text-sm text-[#4B5563] mt-3 leading-relaxed">
              Pendaftaran gratis tanpa biaya layanan tambahan. Data akun tersimpan aman untuk
              kebutuhan sewa kamar maupun pengelolaan unit kos Anda.
            </p>
          </div>
          <div className="space-y-2.5 text-sm text-[#111827] border-t border-[#E5E7EB] pt-5">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>Ajukan sewa &amp; unggah dokumen KTP langsung secara daring</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>Kelola properti, ketersediaan unit &amp; penagihan penghuni</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 max-w-md w-full mx-auto bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="mb-5">
            <h1 className="font-display text-2xl font-extrabold text-[#111827]">
              Daftar Akun Kostelle
            </h1>
            <p className="text-xs text-[#6B7280] mt-1">Buat akun baru sesuai peran Anda</p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F2EE] mb-5">
            <button
              type="button"
              onClick={() => {
                setSelectedRole('TENANT');
                setFormError(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                selectedRole === 'TENANT'
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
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
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              Pemilik Kos
            </button>
          </div>

          {formError && (
            <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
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
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFormError(null);
                }}
                placeholder="nama@email.com"
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Nomor WhatsApp (Opsional)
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
              <label className="block text-xs font-semibold text-[#111827] mb-1">Kata Sandi</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Minimal 6 karakter"
                  className="w-full h-10 px-3.5 pr-10 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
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
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
              />
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-sm font-bold transition-colors mt-2"
            >
              Daftar sebagai {selectedRole === 'OWNER' ? 'Pemilik Kos' : 'Pencari Kos'}
            </button>
          </form>

          <p className="text-center text-xs text-[#6B7280] mt-6">
            Sudah punya akun?{' '}
            <button
              type="button"
              onClick={() => onNavigate({ name: 'login', role: selectedRole })}
              className="font-bold text-[#4B3F35] hover:underline"
            >
              Masuk di sini
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};
