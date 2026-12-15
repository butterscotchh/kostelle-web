import React from 'react';
import { Bell, CheckCircle2, Clock, CreditCard, Lock, AlertCircle, X } from 'lucide-react';
import { NotificationItem } from '../types/kostelle';

export const KostelleLogoMark: React.FC<{ size?: number; className?: string }> = ({
  size = 32,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="40" height="40" rx="11" fill="#6F5E4E" />
    <path
      d="M9 20.5L20 11L31 20.5"
      stroke="#FFFFFF"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12.5 18.5V29C12.5 29.8284 13.1716 30.5 14 30.5H26C26.8284 30.5 27.5 29.8284 27.5 29V18.5"
      stroke="#FFFFFF"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M17.5 30.5V23.5C17.5 22.6716 18.1716 22 19 22H21C21.8284 22 22.5 22.6716 22.5 23.5V30.5"
      stroke="#EFEAE4"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const lower = status.trim().toLowerCase();
  let classes = 'bg-slate-100 text-slate-700 border-slate-200';
  if (lower === 'lunas' || lower === 'disetujui') {
    classes = 'bg-emerald-50 text-emerald-800 border-emerald-200';
  } else if (
    lower === 'menunggu verifikasi' ||
    lower === 'pending' ||
    lower === 'menunggu acc'
  ) {
    classes = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (
    lower === 'belum dibayar' ||
    lower === 'belum bayar' ||
    lower === 'jatuh tempo' ||
    lower === 'ditolak' ||
    lower === 'dibatalkan'
  ) {
    classes = 'bg-red-50 text-red-800 border-red-200';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${classes}`}
    >
      {status}
    </span>
  );
};

export const FeedbackToast: React.FC<{
  message: string | null;
  type?: 'success' | 'error' | 'info';
  onDismiss: () => void;
}> = ({ message, type = 'info', onDismiss }) => {
  if (!message) return null;
  const styles =
    type === 'error'
      ? 'bg-red-700 text-white'
      : type === 'success'
      ? 'bg-emerald-700 text-white'
      : 'bg-[#1E293B] text-white';

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:max-w-md z-50 flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-fade-in">
      <div className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg ${styles}`}>
        <div className="flex items-center gap-2.5">
          {type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{message}</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="p-1 rounded-lg hover:bg-white/15 transition-colors shrink-0"
          aria-label="Tutup notifikasi"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const GuestGateCard: React.FC<{
  title: string;
  description: string;
  onLogin: () => void;
  onRegister: () => void;
}> = ({ title, description, onLogin, onRegister }) => (
  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 md:p-8 text-center max-w-lg mx-auto">
    <div className="w-12 h-12 rounded-xl bg-[#EFEAE4] text-[#6F5E4E] flex items-center justify-center mx-auto mb-4">
      <Lock className="w-6 h-6" />
    </div>
    <h2 className="text-lg font-bold text-[#1E293B] mb-2">{title}</h2>
    <p className="text-sm text-[#64748B] leading-relaxed mb-6">{description}</p>
    <div className="flex flex-col sm:flex-row gap-3 justify-center">
      <button
        type="button"
        onClick={onLogin}
        className="px-5 py-2.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-sm font-semibold transition-colors whitespace-nowrap"
      >
        Masuk Akun
      </button>
      <button
        type="button"
        onClick={onRegister}
        className="px-5 py-2.5 rounded-xl border border-[#6F5E4E] text-[#6F5E4E] hover:bg-[#EFEAE4]/50 text-sm font-semibold transition-colors whitespace-nowrap"
      >
        Daftar Akun Baru
      </button>
    </div>
  </div>
);

export const NotificationCard: React.FC<{ item: NotificationItem }> = ({ item }) => {
  const Icon =
    item.type === 'BILL' ? CreditCard : item.type === 'PAYMENT' ? CheckCircle2 : Clock;
  const iconTone = item.isPaid
    ? 'bg-emerald-50 text-emerald-700'
    : item.type === 'BILL'
    ? 'bg-amber-50 text-amber-800'
    : 'bg-[#EFEAE4] text-[#6F5E4E]';

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex items-start gap-3.5">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconTone}`}>
        {item.type ? <Icon className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <h4 className="text-sm font-bold text-[#1E293B]">{item.title}</h4>
          {item.statusBadge && <StatusBadge status={item.statusBadge} />}
        </div>
        <p className="text-sm text-[#64748B] leading-relaxed">{item.description}</p>
        <p className="text-xs text-[#64748B] mt-2 tabular-nums">{item.timestamp}</p>
      </div>
    </div>
  );
};
