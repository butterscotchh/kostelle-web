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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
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
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <div className="border-b border-[#E5E7EB] pb-4">
        <h1 className="font-display text-2xl font-extrabold text-[#111827] tracking-tight">
          Tagihan &amp; Aktivitas
        </h1>
        <p className="text-sm text-[#6B7280] mt-0.5">
          Ringkasan tagihan bulanan dan riwayat aktivitas penyewa
        </p>
      </div>

      {activeBill && (
        <div className="bg-[#4B3F35] text-white rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A7F3D0]">
              <CreditCard className="w-4 h-4" />
              <span>
                {activeBill.status === 'Menunggu Verifikasi'
                  ? 'Pembayaran Sedang Diverifikasi'
                  : 'Tagihan Aktif Jatuh Tempo'}
              </span>
            </div>
            <h2 className="font-display text-lg font-extrabold">
              {activeBill.kosName} · Kamar {activeBill.roomNumber}
            </h2>
            <p className="text-xs text-[#E5E7EB] tabular-nums">
              <span className="font-mono-code">{activeBill.invoiceId}</span> · {activeBill.period}{' '}
              · Jatuh tempo {activeBill.dueDate}
            </p>
          </div>

          <div className="flex sm:flex-col sm:items-end justify-between gap-3">
            <p className="font-display text-2xl font-extrabold tabular-nums">
              {formatRupiah(activeBill.totalAmount)}
            </p>
            <button
              type="button"
              onClick={() =>
                onNavigate({ name: 'payment', invoiceId: activeBill.invoiceId })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold whitespace-nowrap transition-colors"
            >
              <span>
                {activeBill.status === 'Menunggu Verifikasi' ? 'Lihat Status' : 'Bayar Sekarang'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Invoices Column */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#6B7280]">
              Daftar Tagihan Bulanan
            </h2>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F4F2EE]">
              {(['Semua', 'Belum dibayar', 'Lunas'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterTab(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                    filterTab === tab ? 'bg-white text-[#111827] shadow-xs' : 'text-[#6B7280]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {filteredInvoices.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center">
              <p className="font-display text-sm font-bold text-[#111827]">
                Tidak ada tagihan pada kategori ini
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E5E7EB] rounded-xl divide-y divide-[#E5E7EB]">
              {filteredInvoices.map((inv) => (
                <div
                  key={inv.invoiceId}
                  className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-code text-xs font-semibold text-[#6B7280]">
                        {inv.invoiceId}
                      </span>
                      <StatusBadge status={inv.status} />
                    </div>
                    <h3 className="font-display text-sm font-extrabold text-[#111827] mt-1">
                      {inv.kosName} · Kamar {inv.roomNumber}
                    </h3>
                    <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                      {inv.period} · Jatuh tempo {inv.dueDate}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <p className="font-display text-base font-extrabold text-[#111827] tabular-nums">
                      {formatRupiah(inv.totalAmount)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'payment', invoiceId: inv.invoiceId })}
                      className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                        inv.status === 'Belum dibayar'
                          ? 'bg-[#10B981] hover:bg-[#059669] text-white'
                          : 'border border-[#E5E7EB] hover:bg-[#F9FAFB] text-[#111827]'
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

        {/* Activity Feed Column */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#4B3F35]" />
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#6B7280]">
              Riwayat Aktivitas
            </h2>
          </div>

          {myNotifications.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-8 text-center text-sm text-[#6B7280]">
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
    </div>
  );
};
