import React, { useMemo, useState } from 'react';
import { ArrowRight, Bell, CreditCard } from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute } from '../../types/kostelle';
import { formatRupiah } from '../../utils/formatters';
import {
  GuestGateCard,
  NotificationCard,
  StatusBadge,
} from '../../components/SharedWidgets';

interface NotificationsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({ onNavigate }) => {
  const { userSession, invoices, notifications } = useKostella();
  const [filterTab, setFilterTab] = useState<'Semua' | 'Belum dibayar' | 'Lunas'>('Semua');

  const userEmail = userSession.email.trim().toLowerCase();

  const myInvoices = useMemo(
    () => invoices.filter((i) => i.tenantEmail.trim().toLowerCase() === userEmail),
    [invoices, userEmail]
  );

  const activeBill = useMemo(
    () =>
      myInvoices.find(
        (i) => i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi'
      ),
    [myInvoices]
  );

  const filteredInvoices = useMemo(() => {
    if (filterTab === 'Belum dibayar') {
      return myInvoices.filter(
        (i) => i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi'
      );
    }
    if (filterTab === 'Lunas') {
      return myInvoices.filter((i) => i.status === 'Lunas');
    }
    return myInvoices;
  }, [filterTab, myInvoices]);

  const myNotifications = useMemo(
    () =>
      notifications.filter(
        (n) => !n.recipientEmail || n.recipientEmail.trim().toLowerCase() === userEmail
      ),
    [notifications, userEmail]
  );

  if (userSession.isGuest || !userSession.isLoggedIn) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <GuestGateCard
          title="Masuk untuk Melihat Tagihan & Aktivitas"
          description="Kelola tagihan sewa bulanan, unggah bukti pembayaran BCA VA atau QRIS, dan pantau pembaruan dari pemilik kos."
          onLogin={() => onNavigate({ name: 'login', role: 'TENANT' })}
          onRegister={() => onNavigate({ name: 'register', role: 'TENANT' })}
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E293B] tracking-tight">
          Tagihan &amp; Aktivitas
        </h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Ringkasan tagihan bulanan dan notifikasi sewa Anda
        </p>
      </div>

      {/* Featured Active Bill */}
      {activeBill && (
        <div className="bg-[#6F5E4E] text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#EFEAE4]">
              <CreditCard className="w-4 h-4" />
              <span>
                {activeBill.status === 'Menunggu Verifikasi'
                  ? 'Pembayaran Sedang Diverifikasi'
                  : 'Tagihan Aktif Jatuh Tempo'}
              </span>
            </div>
            <h2 className="text-lg font-extrabold">
              {activeBill.kosName} · Kamar {activeBill.roomNumber}
            </h2>
            <p className="text-xs text-[#EFEAE4] tabular-nums">
              {activeBill.invoiceId} · {activeBill.period} · Jatuh tempo {activeBill.dueDate}
            </p>
          </div>

          <div className="flex sm:flex-col sm:items-end justify-between gap-3">
            <p className="text-xl font-extrabold tabular-nums">
              {formatRupiah(activeBill.totalAmount)}
            </p>
            <button
              type="button"
              onClick={() =>
                onNavigate({ name: 'payment', invoiceId: activeBill.invoiceId })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#534538] hover:bg-[#EFEAE4] text-xs font-bold whitespace-nowrap transition-colors"
            >
              <span>
                {activeBill.status === 'Menunggu Verifikasi' ? 'Lihat Status' : 'Bayar Sekarang'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Monthly Invoices List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">
            Daftar Tagihan Bulanan
          </h2>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#EFEAE4]">
            {(['Semua', 'Belum dibayar', 'Lunas'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  filterTab === tab ? 'bg-white text-[#1E293B] shadow-xs' : 'text-[#64748B]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center">
            <p className="text-sm font-bold text-[#1E293B]">
              Tidak ada tagihan pada kategori ini
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredInvoices.map((inv) => (
              <div
                key={inv.invoiceId}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#64748B] tabular-nums">
                      {inv.invoiceId}
                    </p>
                    <h3 className="text-sm font-extrabold text-[#1E293B] mt-0.5">
                      {inv.kosName} · Kamar {inv.roomNumber}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">{inv.period}</p>
                  </div>
                  <StatusBadge status={inv.status} />
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-[#64748B] tabular-nums">
                      Jatuh tempo {inv.dueDate}
                    </p>
                    <p className="text-base font-extrabold text-[#1E293B] tabular-nums">
                      {formatRupiah(inv.totalAmount)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'payment', invoiceId: inv.invoiceId })}
                    className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                      inv.status === 'Belum dibayar'
                        ? 'bg-[#6F5E4E] hover:bg-[#534538] text-white'
                        : 'border border-[#E2E8F0] hover:bg-slate-50 text-[#1E293B]'
                    }`}
                  >
                    {inv.status === 'Belum dibayar'
                      ? 'Bayar'
                      : inv.status === 'Lunas'
                      ? 'Bukti Lunas'
                      : 'Detail'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Activity Notifications */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#6F5E4E]" />
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">
            Riwayat Aktivitas
          </h2>
        </div>

        {myNotifications.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-[#64748B]">
            Belum ada aktivitas terbaru.
          </div>
        ) : (
          <div className="space-y-3">
            {myNotifications.map((item) => (
              <NotificationCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
