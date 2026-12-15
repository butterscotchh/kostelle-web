import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute, UserRole } from '../../types/kostelle';
import { validateEmail, validatePassword } from '../../utils/formatters';
import { KostelleLogoMark } from '../../components/SharedWidgets';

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

  // Forgot password modal state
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
              <h1 className="text-xl font-extrabold text-[#1E293B]">Masuk ke Kostelle</h1>
              <p className="text-xs text-[#64748B]">
                Pilih peran akun Anda untuk melanjutkan
              </p>
            </div>
          </div>

          {/* Role Toggle */}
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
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
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[#1E293B]">
                  Kata Sandi
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetNewPass('');
                    setResetConfirmPass('');
                    setResetError(null);
                    setShowResetModal(true);
                  }}
                  className="text-xs font-semibold text-[#6F5E4E] hover:underline"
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
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1E293B]"
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-sm font-bold transition-colors"
            >
              Masuk sebagai {selectedRole === 'OWNER' ? 'Pemilik Kos' : 'Pencari Kos'}
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="mt-5 pt-4 border-t border-[#E2E8F0]">
            <p className="text-[11px] font-semibold text-[#64748B] mb-2">
              Isi cepat akun demo untuk uji coba:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('TENANT')}
                className="px-3 py-2 rounded-xl border border-[#E2E8F0] hover:bg-[#EFEAE4]/50 text-xs font-semibold text-[#1E293B] text-left transition-colors"
              >
                <span className="block">Nadia Putri</span>
                <span className="text-[11px] text-[#64748B] font-normal">Pencari Kos</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('OWNER')}
                className="px-3 py-2 rounded-xl border border-[#E2E8F0] hover:bg-[#EFEAE4]/50 text-xs font-semibold text-[#1E293B] text-left transition-colors"
              >
                <span className="block">Ibu Ratna</span>
                <span className="text-[11px] text-[#64748B] font-normal">Pemilik Kos</span>
              </button>
            </div>
          </div>

          <p className="text-center text-xs text-[#64748B] mt-6">
            Belum punya akun?{' '}
            <button
              type="button"
              onClick={() => onNavigate({ name: 'register', role: selectedRole })}
              className="font-bold text-[#6F5E4E] hover:underline"
            >
              Daftar sekarang
            </button>
          </p>
        </div>
      </div>

      {/* Password Reset Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#6F5E4E]" />
                <h2 className="text-base font-bold text-[#1E293B]">Atur Ulang Kata Sandi</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="p-1 rounded-lg text-[#64748B] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {resetError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
                {resetError}
              </div>
            )}

            <form onSubmit={handleResetSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#64748B]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold"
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
