import React from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  AlertCircle,
  X,
} from 'lucide-react';
import { NotificationItem } from '../types/kostelle';

export const KostelleLogoMark: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => (
  <img
    src="/images/kostelle-logo.png"
    alt="Kostelle"
    referrerPolicy="no-referrer"
    style={{ width: size, height: size }}
    className={`object-contain shrink-0 ${className}`}
  />
);

export const KostelleLogoFull: React.FC<{ size?: number; className?: string }> = ({
  size = 84,
  className = '',
}) => (
  <div
    style={{ width: size, height: size }}
    className={`rounded-2xl border border-[#E5E7EB] bg-white p-3 shrink-0 flex items-center justify-center shadow-xs ${className}`}
  >
    <img
      src="/images/kostelle-logo.png"
      alt="Logo Kostelle"
      referrerPolicy="no-referrer"
      className="w-full h-full object-contain"
    />
  </div>
);

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const lower = status.trim().toLowerCase();
  let classes = 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]';
  if (lower === 'lunas' || lower === 'disetujui') {
    classes = 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
  } else if (
    lower === 'menunggu verifikasi' ||
    lower === 'pending' ||
    lower === 'menunggu acc'
  ) {
    classes = 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
  } else if (
    lower === 'belum dibayar' ||
    lower === 'belum bayar' ||
    lower === 'jatuh tempo' ||
    lower === 'ditolak' ||
    lower === 'dibatalkan'
  ) {
    classes = 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border whitespace-nowrap ${classes}`}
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
      ? 'bg-[#991B1B] text-white border-[#7F1D1D]'
      : type === 'success'
      ? 'bg-[#065F46] text-white border-[#047857]'
      : 'bg-[#111827] text-white border-[#1F2937]';

  return (
    <div className="fixed bottom-18 md:bottom-6 right-4 left-4 md:left-auto md:max-w-md z-50">
      <div
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${styles}`}
      >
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
  <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 md:p-10 text-center max-w-lg mx-auto">
    <div className="w-12 h-12 rounded-xl bg-[#F4F2EE] text-[#4B3F35] flex items-center justify-center mx-auto mb-4">
      <Lock className="w-5 h-5" />
    </div>
    <h2 className="font-display text-xl font-bold text-[#111827] mb-2">{title}</h2>
    <p className="text-sm text-[#4B5563] leading-relaxed mb-6">{description}</p>
    <div className="flex flex-col sm:flex-row gap-3 justify-center">
      <button
        type="button"
        onClick={onLogin}
        className="px-5 py-2.5 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-sm font-semibold transition-colors whitespace-nowrap"
      >
        Masuk Akun
      </button>
      <button
        type="button"
        onClick={onRegister}
        className="px-5 py-2.5 rounded-lg border border-[#D1D5DB] text-[#111827] hover:bg-[#F9FAFB] text-sm font-semibold transition-colors whitespace-nowrap"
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
    ? 'bg-[#ECFDF5] text-[#047857]'
    : item.type === 'BILL'
    ? 'bg-[#FFFBEB] text-[#B45309]'
    : 'bg-[#F4F2EE] text-[#4B3F35]';

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 sm:p-5 flex items-start gap-4 hover:border-[#D1D5DB] transition-colors">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconTone}`}>
        {item.type ? <Icon className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <h4 className="font-display text-sm font-bold text-[#111827]">{item.title}</h4>
          {item.statusBadge && <StatusBadge status={item.statusBadge} />}
        </div>
        <p className="text-sm text-[#4B5563] leading-relaxed">{item.description}</p>
        <p className="text-xs text-[#6B7280] mt-2 tabular-nums">{item.timestamp}</p>
      </div>
    </div>
  );
};

export const GetAppPopup: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="region"
      aria-label="Get the App"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40"
    >
      <div className="inline-flex items-center gap-1 bg-white border border-[#E5E7EB] rounded-xl p-1 shadow-lg shadow-[#111827]/10">
        <a
          href="https://github.com/butterscotchh/Kostelle-mobile/releases/tag/1.0.2"
          target="_blank"
          rel="noopener noreferrer"
          className="px-3.5 py-2 rounded-lg font-display text-xs font-bold tracking-tight text-[#4B3F35] hover:bg-[#F4F2EE] transition-colors whitespace-nowrap"
        >
          Get the App
        </a>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup tombol Get the App"
          className="p-1.5 rounded-lg text-[#4B3F35]/70 hover:text-[#4B3F35] hover:bg-[#F4F2EE] transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
