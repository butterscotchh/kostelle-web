import React, { useMemo, useState } from 'react';
import { Building2, Calendar, CheckCircle2, CreditCard, Home, XCircle } from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute, RentalApplication } from '../../types/kostelle';
import {
  formatRupiah,
  isPendingApplicationStatus,
  resolveKosImageSrc,
} from '../../utils/formatters';
import { GuestGateCard, StatusBadge } from '../../components/SharedWidgets';

interface RentalStatusPageProps {
  onNavigate: (route: AppRoute) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const RentalStatusPage: React.FC<RentalStatusPageProps> = ({
  onNavigate,
  onShowToast,
}) => {
  const {
    userSession,
    applications,
    invoices,
    kosList,
    roomUnits,
    cancelPendingApplicationByTenant,
  } = useKostella();

  const [cancelTarget, setCancelTarget] = useState<RentalApplication | null>(null);

  const userEmail = userSession.email.trim().toLowerCase();

  const myApplications = useMemo(
    () => applications.filter((a) => a.email.trim().toLowerCase() === userEmail),
    [applications, userEmail]
  );

  const myInvoices = useMemo(
    () => invoices.filter((i) => i.tenantEmail.trim().toLowerCase() === userEmail),
    [invoices, userEmail]
  );

  const activeRentals = useMemo(() => {
    return myApplications
      .filter((app) => app.status === 'Disetujui')
      .filter((app) => {
        const room = roomUnits.find(
          (r) => r.kosId === app.kosId && r.roomNumber === app.roomNumber && !r.isDeleted
        );
        return room ? room.isOccupied : true;
      });
  }, [myApplications, roomUnits]);

  if (userSession.isGuest || !userSession.isLoggedIn) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <GuestGateCard
          title="Masuk untuk Melihat Status Sewa"
          description="Pantau pengajuan kamar kos, masa aktif hunian, dan pembayaran tagihan bulanan Anda setelah masuk ke akun Kostelle."
          onLogin={() => onNavigate({ name: 'login', role: 'TENANT' })}
          onRegister={() => onNavigate({ name: 'register', role: 'TENANT' })}
        />
      </div>
    );
  }

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const res = await cancelPendingApplicationByTenant(cancelTarget.id);
    setCancelTarget(null);
    onShowToast(res.message || 'Pengajuan dibatalkan.', res.ok ? 'success' : 'error');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <div className="border-b border-[#E5E7EB] pb-4">
        <h1 className="font-display text-2xl font-extrabold text-[#111827] tracking-tight">
          Hunian &amp; Pengajuan Saya
        </h1>
        <p className="text-sm text-[#6B7280] mt-0.5">
          Pantau kamar kos yang sedang Anda tempati beserta seluruh riwayat pengajuan sewa
        </p>
      </div>

      {/* Active Rentals */}
      <section className="space-y-4">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#6B7280]">
          Kamar Aktif Ditempati
        </h2>

        {activeRentals.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-[#F4F2EE] text-[#4B3F35] flex items-center justify-center shrink-0">
                <Home className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-[#111827]">
                  Belum ada kamar aktif
                </p>
                <p className="text-xs text-[#6B7280]">
                  Telusuri pilihan kos terverifikasi dan ajukan sewa untuk mulai menempati kamar.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'search' })}
              className="px-4 py-2.5 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-bold whitespace-nowrap"
            >
              Jelajahi Pilihan Kos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeRentals.map((rental) => {
              const kos = kosList.find((k) => k.id === rental.kosId);
              const linkedInvoices = myInvoices.filter(
                (i) =>
                  i.applicationId === rental.id ||
                  (i.kosId === rental.kosId && i.roomNumber === rental.roomNumber)
              );
              const nextUnpaid = linkedInvoices.find(
                (i) => i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi'
              );
              const latestPaid = linkedInvoices.find((i) => i.status === 'Lunas');

              return (
                <div
                  key={rental.id}
                  className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div className="p-5 flex gap-4">
                    <img
                      src={resolveKosImageSrc(rental.kosId, kos?.imageRes, kos?.imageUri)}
                      alt={rental.kosName}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-lg object-cover shrink-0 bg-[#F4F2EE]"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-bold text-[#047857]">
                        Aktif · Kamar {rental.roomNumber}
                      </span>
                      <h3 className="font-display text-base font-extrabold text-[#111827] truncate mt-1">
                        {rental.kosName}
                      </h3>
                      <p className="text-xs text-[#6B7280] truncate mt-0.5">
                        {kos?.address || 'Sleman, Yogyakarta'}
                      </p>
                      <p className="text-xs font-semibold text-[#4B3F35] mt-1.5 tabular-nums">
                        Masuk {rental.startDate} · {rental.rentalDuration}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-[#F8F9FA] border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'detail', kosId: rental.kosId })}
                      className="text-xs font-semibold text-[#4B3F35] hover:underline"
                    >
                      Lihat Detail Kos
                    </button>

                    {nextUnpaid ? (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ name: 'payment', invoiceId: nextUnpaid.invoiceId })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold whitespace-nowrap"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>
                          {nextUnpaid.status === 'Menunggu Verifikasi'
                            ? 'Status Bayar'
                            : `Bayar Bln ${nextUnpaid.monthIndex}`}
                        </span>
                      </button>
                    ) : latestPaid ? (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ name: 'payment', invoiceId: latestPaid.invoiceId })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-xs font-bold whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Bukti Lunas</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Applications History */}
      <section className="space-y-4">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#6B7280]">
          Riwayat Pengajuan Sewa
        </h2>

        {myApplications.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center">
            <Building2 className="w-8 h-8 text-[#6B7280] mx-auto mb-2" />
            <p className="font-display text-sm font-bold text-[#111827]">
              Belum ada pengajuan sewa
            </p>
            <p className="text-xs text-[#6B7280] mt-1">
              Semua pengajuan kamar kos yang Anda kirim akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-[#E5E7EB] rounded-xl divide-y divide-[#E5E7EB]">
            {myApplications.map((app) => {
              const appInvoices = myInvoices
                .filter((inv) => inv.applicationId === app.id)
                .sort((a, b) => a.monthIndex - b.monthIndex);
              const nextPayable = appInvoices.find((i) => i.status === 'Belum dibayar');
              const verifyingInv = appInvoices.find(
                (i) => i.status === 'Menunggu Verifikasi'
              );
              const paidInv = appInvoices.find((i) => i.status === 'Lunas');
              const isPending = isPendingApplicationStatus(app.status);

              return (
                <div key={app.id} className="p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono-code text-xs font-semibold text-[#6B7280]">
                          {app.id}
                        </span>
                        <StatusBadge status={app.status} />
                      </div>
                      <h3 className="font-display text-base font-extrabold text-[#111827] mt-1.5">
                        {app.kosName} · Kamar {app.roomNumber}
                      </h3>
                      <p className="text-xs text-[#6B7280] mt-1 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>
                          Mulai {app.startDate} · {app.rentalDuration} · Diajukan{' '}
                          {app.submittedAt}
                        </span>
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-xs text-[#6B7280]">Harga Kamar</p>
                      <p className="font-display text-base font-extrabold text-[#111827] tabular-nums">
                        {formatRupiah(app.monthlyPrice)}
                        <span className="text-xs font-normal text-[#6B7280]">/bln</span>
                      </p>
                    </div>
                  </div>

                  {app.notes && (
                    <p className="text-xs text-[#4B5563] bg-[#F8F9FA] px-3.5 py-2 rounded-lg border border-[#E5E7EB]">
                      Catatan: {app.notes}
                    </p>
                  )}

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'detail', kosId: app.kosId })}
                      className="px-3.5 py-2 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827]"
                    >
                      Detail Kos
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {isPending && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(app)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] text-xs font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Batalkan</span>
                        </button>
                      )}

                      {nextPayable && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({ name: 'payment', invoiceId: nextPayable.invoiceId })
                          }
                          className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold"
                        >
                          Bayar Bln {nextPayable.monthIndex}
                        </button>
                      )}

                      {!nextPayable && verifyingInv && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({ name: 'payment', invoiceId: verifyingInv.invoiceId })
                          }
                          className="px-4 py-2 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-xs font-bold"
                        >
                          Status Verifikasi
                        </button>
                      )}

                      {!nextPayable && !verifyingInv && paidInv && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({ name: 'payment', invoiceId: paidInv.invoiceId })
                          }
                          className="px-4 py-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-xs font-bold"
                        >
                          Bukti Lunas
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {cancelTarget && (
        <div className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-sm p-6 shadow-xl space-y-4">
            <h3 className="font-display text-base font-bold text-[#111827]">
              Batalkan Pengajuan Sewa?
            </h3>
            <p className="text-sm text-[#4B5563]">
              Pengajuan sewa untuk <strong>{cancelTarget.kosName}</strong> (Kamar{' '}
              {cancelTarget.roomNumber}) akan dibatalkan. Anda dapat mengajukan kos lain
              setelahnya.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold"
              >
                Ya, Batalkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
