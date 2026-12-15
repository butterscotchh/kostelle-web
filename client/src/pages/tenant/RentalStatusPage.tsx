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
    () =>
      applications.filter((a) => a.email.trim().toLowerCase() === userEmail),
    [applications, userEmail]
  );

  const myInvoices = useMemo(
    () =>
      invoices.filter((i) => i.tenantEmail.trim().toLowerCase() === userEmail),
    [invoices, userEmail]
  );

  // Active occupied kos derived from approved applications backed by occupied rooms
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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E293B] tracking-tight">Kos Saya</h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Status hunian aktif dan riwayat pengajuan sewa Anda
        </p>
      </div>

      {/* Active Occupied Kos Section */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">
          Kos yang Sedang Ditempati
        </h2>

        {activeRentals.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#EFEAE4] text-[#6F5E4E] flex items-center justify-center shrink-0">
                <Home className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#1E293B]">Belum ada kamar aktif</p>
                <p className="text-xs text-[#64748B]">
                  Jelajahi kos tersedia dan ajukan sewa untuk mulai menempati kamar.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'search' })}
              className="px-4 py-2.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold whitespace-nowrap"
            >
              Cari Kos Sekarang
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeRentals.map((rental) => {
              const kos = kosList.find((k) => k.id === rental.kosId);
              const linkedInvoices = myInvoices.filter(
                (i) => i.applicationId === rental.id || (i.kosId === rental.kosId && i.roomNumber === rental.roomNumber)
              );
              const nextUnpaid = linkedInvoices.find(
                (i) => i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi'
              );
              const latestPaid = linkedInvoices.find((i) => i.status === 'Lunas');

              return (
                <div
                  key={rental.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-xs"
                >
                  <div className="p-5 flex gap-4">
                    <img
                      src={resolveKosImageSrc(rental.kosId, kos?.imageRes, kos?.imageUri)}
                      alt={rental.kosName}
                      className="w-20 h-20 rounded-xl object-cover shrink-0 bg-[#EFEAE4]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#065F46] bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          Aktif · Kamar {rental.roomNumber}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-[#1E293B] truncate mt-1.5">
                        {rental.kosName}
                      </h3>
                      <p className="text-xs text-[#64748B] truncate mt-0.5">
                        {kos?.address || 'Sleman, Yogyakarta'}
                      </p>
                      <p className="text-xs font-semibold text-[#6F5E4E] mt-1.5 tabular-nums">
                        Masuk: {rental.startDate} · {rental.rentalDuration}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-[#F9FAFB] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'detail', kosId: rental.kosId })}
                      className="text-xs font-semibold text-[#6F5E4E] hover:underline"
                    >
                      Lihat Detail Kos
                    </button>

                    {nextUnpaid ? (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ name: 'payment', invoiceId: nextUnpaid.invoiceId })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold whitespace-nowrap"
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
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold whitespace-nowrap"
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

      {/* Applications History Section */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">
          Riwayat Pengajuan Sewa
        </h2>

        {myApplications.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center">
            <Building2 className="w-8 h-8 text-[#64748B] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#1E293B]">Belum ada pengajuan sewa</p>
            <p className="text-xs text-[#64748B] mt-1">
              Semua pengajuan kamar kos yang Anda kirim akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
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
                <div
                  key={app.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#64748B] tabular-nums">
                          {app.id}
                        </span>
                        <StatusBadge status={app.status} />
                      </div>
                      <h3 className="text-base font-extrabold text-[#1E293B] mt-1">
                        {app.kosName} · Kamar {app.roomNumber}
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>
                          Mulai {app.startDate} · {app.rentalDuration} · Diajukan{' '}
                          {app.submittedAt}
                        </span>
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-[#64748B]">Harga Kamar</p>
                      <p className="text-sm font-extrabold text-[#1E293B] tabular-nums">
                        {formatRupiah(app.monthlyPrice)}/bln
                      </p>
                    </div>
                  </div>

                  {app.notes && (
                    <p className="text-xs text-[#64748B] bg-[#F9FAFB] px-3 py-2 rounded-xl border border-[#E2E8F0]">
                      Catatan: {app.notes}
                    </p>
                  )}

                  <div className="pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'detail', kosId: app.kosId })}
                      className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#1E293B]"
                    >
                      Detail Kos
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {isPending && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(app)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold"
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
                          className="px-4 py-2 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold"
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
                          className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold"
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
                          className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold"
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

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-sm p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-[#1E293B]">Batalkan Pengajuan Sewa?</h3>
            <p className="text-sm text-[#64748B]">
              Pengajuan sewa untuk <strong>{cancelTarget.kosName}</strong> (Kamar{' '}
              {cancelTarget.roomNumber}) akan dibatalkan. Anda dapat mengajukan kos lain
              setelahnya.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#64748B]"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-xl bg-[#B91C1C] hover:bg-red-800 text-white text-xs font-bold"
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
