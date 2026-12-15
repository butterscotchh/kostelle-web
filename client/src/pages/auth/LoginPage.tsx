import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute, UserRole } from '../../types/kostelle';
import { validateEmail, validatePassword } from '../../utils/formatters';
import { KostelleLogoFull, KostelleLogoMark } from '../../components/SharedWidgets';

interface LoginPageProps {
  initialRole: UserRole;
  onNavigate: (route: AppRoute) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  initialRole,
  onNavigate,
  onShowToast,
}) => {
  const { signInWithRole, resetPasswordDirect, pendingRentKosId, setPendingRentKosId } =
    useKostella();

  const [selectedRole, setSelectedRole] = useState<UserRole>(
    initialRole === 'OWNER' ? 'OWNER' : 'TENANT'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

    const res = await signInWithRole(email, password, selectedRole);
    if (!res.ok) {
      setFormError(res.message || 'Gagal masuk.');
      return;
    }

    onShowToast('Berhasil masuk ke Kostelle.', 'success');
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

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmail(resetEmail);
    if (emailErr) {
      setResetError(emailErr);
      return;
    }
    const passErr = validatePassword(resetNewPass);
    if (passErr) {
      setResetError(passErr);
      return;
    }
    if (resetNewPass !== resetConfirmPass) {
      setResetError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    const res = await resetPasswordDirect(resetEmail, resetNewPass);
    if (!res.ok) {
      setResetError(res.message || 'Gagal memperbarui kata sandi.');
      return;
    }
    setShowResetModal(false);
    setEmail(resetEmail);
    setPassword('');
    onShowToast(res.message || 'Kata sandi diperbarui.', 'success');
  };

  const fillDemo = (role: UserRole) => {
    setSelectedRole(role);
    setFormError(null);
    if (role === 'OWNER') {
      setEmail('pemilik@kostelle.id');
      setPassword('password123');
    } else {
      setEmail('nadia.putri@mail.umn.ac.id');
      setPassword('password123');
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
        {/* Left Brand Showcase */}
        <div className="hidden lg:flex lg:col-span-5 flex-col gap-6 pr-4">
          <KostelleLogoFull size={92} />
          <div>
            <h2 className="font-display text-3xl font-extrabold text-[#111827] tracking-tight leading-tight">
              Satu akun terintegrasi untuk penyewa maupun pengelola kos.
            </h2>
            <p className="text-sm text-[#4B5563] mt-3 leading-relaxed">
              Masuk sebagai Pencari Kos untuk mengajukan sewa serta melunasi tagihan bulanan,
              atau sebagai Pemilik Kos untuk memantau okupansi kamar dan arus kas properti.
            </p>
          </div>
          <div className="space-y-2.5 text-sm text-[#111827] border-t border-[#E5E7EB] pt-5">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>Rincian biaya listrik, air &amp; laundry transparan</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>Pembayaran BCA Virtual Account &amp; QRIS terintegrasi</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>Pantau status sewa dan pengajuan secara real-time</span>
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="lg:col-span-7 max-w-md w-full mx-auto bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-extrabold text-[#111827]">
              Masuk ke Kostelle
            </h1>
            <p className="text-xs text-[#6B7280] mt-1">
              Pilih peran akun Anda sebelum melanjutkan
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F2EE] mb-6">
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFormError(null);
                }}
                placeholder="nama@email.com"
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#4B3F35]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[#111827]">Kata Sandi</label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetNewPass('');
                    setResetConfirmPass('');
                    setResetError(null);
                    setShowResetModal(true);
                  }}
                  className="text-xs font-semibold text-[#047857] hover:underline"
                >
                  Lupa kata sandi?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Minimal 6 karakter"
                  className="w-full h-11 px-3.5 pr-10 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#4B3F35]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827]"
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-sm font-bold transition-colors"
            >
              Masuk sebagai {selectedRole === 'OWNER' ? 'Pemilik Kos' : 'Pencari Kos'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#E5E7EB]">
            <p className="text-[11px] font-semibold text-[#6B7280] mb-2">
              Akses cepat akun demo untuk pengujian:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('TENANT')}
                className="px-3 py-2 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827] text-left transition-colors"
              >
                <span className="block">Nadia Putri</span>
                <span className="text-[11px] text-[#6B7280] font-normal">Pencari Kos</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('OWNER')}
                className="px-3 py-2 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827] text-left transition-colors"
              >
                <span className="block">Ibu Ratna</span>
                <span className="text-[11px] text-[#6B7280] font-normal">Pemilik Kos</span>
              </button>
            </div>
          </div>

          <p className="text-center text-xs text-[#6B7280] mt-6">
            Belum punya akun?{' '}
            <button
              type="button"
              onClick={() => onNavigate({ name: 'register', role: selectedRole })}
              className="font-bold text-[#4B3F35] hover:underline"
            >
              Daftar sekarang
            </button>
          </p>
        </div>
      </main>

      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#4B3F35]" />
                <h2 className="font-display text-base font-bold text-[#111827]">
                  Atur Ulang Kata Sandi
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="p-1 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {resetError && (
              <div className="mb-3 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] font-medium">
                {resetError}
              </div>
            )}

            <form onSubmit={handleResetSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1">
                  Email Terdaftar
                </label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => {
                    setResetEmail(e.target.value);
                    setResetError(null);
                  }}
                  placeholder="nama@email.com"
                  className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1">
                  Kata Sandi Baru
                </label>
                <input
                  type="password"
                  value={resetNewPass}
                  onChange={(e) => {
                    setResetNewPass(e.target.value);
                    setResetError(null);
                  }}
                  placeholder="Minimal 6 karakter"
                  className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type="password"
                  value={resetConfirmPass}
                  onChange={(e) => {
                    setResetConfirmPass(e.target.value);
                    setResetError(null);
                  }}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-bold"
                >
                  Simpan Kata Sandi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
