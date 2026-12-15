import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  Eye,
  FileText,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute } from '../../types/kostelle';
import {
  formatRupiah,
  formatShortMonth,
  isPendingApplicationStatus,
  isPdfFile,
} from '../../utils/formatters';
import { StatusBadge } from '../../components/SharedWidgets';

interface OwnerDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const OwnerDashboardPage: React.FC<OwnerDashboardPageProps> = ({
  onNavigate,
  onShowToast,
}) => {
  const {
    kosList,
    roomUnits,
    applications,
    invoices,
    approveApplication,
    rejectApplication,
  } = useKostella();

  const [previewKtpUri, setPreviewKtpUri] = useState<string | null>(null);

  const activeRooms = useMemo(
    () => roomUnits.filter((r) => !r.isDeleted),
    [roomUnits]
  );
  const totalRooms = activeRooms.length;
  const occupiedRooms = activeRooms.filter((r) => r.isOccupied).length;
  const availableRooms = Math.max(0, totalRooms - occupiedRooms);

  const verifiedRevenue = useMemo(
    () =>
      invoices
        .filter((i) => i.status === 'Lunas')
        .reduce((sum, i) => sum + i.totalAmount, 0),
    [invoices]
  );

  const pendingRevenue = useMemo(
    () =>
      invoices
        .filter(
          (i) => i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi'
        )
        .reduce((sum, i) => sum + i.totalAmount, 0),
    [invoices]
  );

  // 4-month cashflow aggregation from Lunas invoices
  const monthlyCashflow = useMemo(() => {
    const now = new Date();
    const maxEpoch = invoices.reduce(
      (max, inv) => Math.max(max, inv.dueDateEpochDay || 0),
      Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), 1) / 86_400_000)
    );
    const anchorDate = new Date(maxEpoch * 86_400_000);
    const buckets: Array<{ label: string; year: number; month: number; total: number }> = [];
    for (let offset = -3; offset <= 0; offset++) {
      const d = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + offset, 1);
      buckets.push({
        label: formatShortMonth(d),
        year: d.getFullYear(),
        month: d.getMonth(),
        total: 0,
      });
    }

    invoices
      .filter((inv) => inv.status === 'Lunas' && inv.dueDateEpochDay > 0)
      .forEach((inv) => {
        const d = new Date(inv.dueDateEpochDay * 86_400_000);
        const match = buckets.find(
          (b) => b.year === d.getUTCFullYear() && b.month === d.getUTCMonth()
        );
        if (match) {
          match.total += inv.totalAmount;
        }
      });

    const maxTotal = Math.max(1, ...buckets.map((b) => b.total));
    return buckets.map((b) => ({
      ...b,
      heightPct: b.total > 0 ? Math.max(14, Math.round((b.total / maxTotal) * 100)) : 6,
    }));
  }, [invoices]);

  const sortedApplications = useMemo(() => {
    return [...applications].sort((a, b) => {
      const aPend = isPendingApplicationStatus(a.status) ? 0 : 1;
      const bPend = isPendingApplicationStatus(b.status) ? 0 : 1;
      return aPend - bPend;
    });
  }, [applications]);

  const pendingAppCount = applications.filter((a) =>
    isPendingApplicationStatus(a.status)
  ).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E293B] tracking-tight">
            Beranda Mitra
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Ringkasan pemasukan, okupansi {kosList.length} properti, dan pengajuan masuk
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'ownerManageRooms' })}
            className="px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-bold text-[#1E293B]"
          >
            Kelola Kamar
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'ownerBilling' })}
            className="px-4 py-2 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold"
          >
            Tagihan Penghuni
          </button>
        </div>
      </div>

      {/* Revenue + Room Counters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-[#6F5E4E] text-white rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#EFEAE4] uppercase tracking-wider">
              Pemasukan Terverifikasi (Lunas)
            </span>
            <TrendingUp className="w-5 h-5 text-[#EFEAE4]" />
          </div>
          <div>
            <p className="text-3xl font-extrabold tabular-nums">
              {formatRupiah(verifiedRevenue)}
            </p>
            <p className="text-xs text-[#EFEAE4] mt-1 tabular-nums">
              Menunggu pembayaran / verifikasi: {formatRupiah(pendingRevenue)}
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col justify-between">
            <Building2 className="w-5 h-5 text-[#6F5E4E]" />
            <div className="mt-3">
              <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums">
                {totalRooms}
              </p>
              <p className="text-xs font-semibold text-[#64748B]">Total Kamar</p>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col justify-between">
            <Users className="w-5 h-5 text-[#10B981]" />
            <div className="mt-3">
              <p className="text-2xl font-extrabold text-[#065F46] tabular-nums">
                {occupiedRooms}
              </p>
              <p className="text-xs font-semibold text-[#64748B]">Terisi</p>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col justify-between">
            <Clock className="w-5 h-5 text-[#B7791F]" />
            <div className="mt-3">
              <p className="text-2xl font-extrabold text-[#B7791F] tabular-nums">
                {availableRooms}
              </p>
              <p className="text-xs font-semibold text-[#64748B]">Tersedia</p>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Month Cashflow Chart */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base font-bold text-[#1E293B]">
              Ringkasan Pemasukan 4 Bulan
            </h2>
            <p className="text-xs text-[#64748B]">
              Berdasarkan tagihan berstatus Lunas setiap bulan
            </p>
          </div>
          <span className="text-xs font-semibold text-[#6F5E4E] tabular-nums">
            Total Lunas: {formatRupiah(verifiedRevenue)}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-4 items-end h-44 pt-6 px-2">
          {monthlyCashflow.map((item) => (
            <div key={item.label} className="flex flex-col items-center h-full justify-end gap-2">
              <span className="text-[11px] font-bold text-[#1E293B] tabular-nums text-center">
                {item.total > 0 ? formatRupiah(item.total) : 'Rp0'}
              </span>
              <div className="w-full max-w-[64px] flex-1 flex items-end">
                <div
                  style={{ height: `${item.heightPct}%` }}
                  className={`w-full rounded-t-xl transition-all ${
                    item.total > 0 ? 'bg-[#6F5E4E]' : 'bg-[#EFEAE4]'
                  }`}
                />
              </div>
              <span className="text-xs font-bold text-[#64748B]">{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Incoming Rental Applications */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#1E293B]">
              Pengajuan Sewa Masuk
            </h2>
            <p className="text-xs text-[#64748B]">
              {pendingAppCount > 0
                ? `${pendingAppCount} pengajuan menunggu persetujuan Anda`
                : 'Semua pengajuan telah diproses'}
            </p>
          </div>
        </div>

        {sortedApplications.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-[#64748B]">
            Belum ada pengajuan sewa masuk.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedApplications.map((app) => {
              const isPending = isPendingApplicationStatus(app.status);
              return (
                <div
                  key={app.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-[#64748B] tabular-nums">
                          {app.id}
                        </span>
                        <h3 className="text-base font-extrabold text-[#1E293B]">
                          {app.fullName}
                        </h3>
                        <p className="text-xs text-[#64748B]">
                          {app.phoneNumber} · {app.email}
                        </p>
                      </div>
                      <StatusBadge status={app.status} />
                    </div>

                    <div className="p-3 rounded-xl bg-[#F9FAFB] border border-[#E2E8F0] text-xs space-y-1">
                      <p className="font-bold text-[#1E293B]">
                        {app.kosName} · Kamar {app.roomNumber}
                      </p>
                      <p className="text-[#64748B]">
                        Mulai {app.startDate} · Durasi {app.rentalDuration}
                      </p>
                      {app.notes && (
                        <p className="text-[#64748B] italic">Catatan: &ldquo;{app.notes}&rdquo;</p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                    {app.ktpImageUri ? (
                      <button
                        type="button"
                        onClick={() => setPreviewKtpUri(app.ktpImageUri)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#1E293B]"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#6F5E4E]" />
                        <span>Lihat KTP</span>
                      </button>
                    ) : (
                      <span className="text-xs text-[#64748B]">Tanpa lampiran KTP</span>
                    )}

                    {isPending && (
                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await rejectApplication(app.id);
                            onShowToast(
                              res.message || 'Pengajuan ditolak.',
                              res.ok ? 'info' : 'error'
                            );
                          }}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Tolak</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await approveApplication(app.id);
                            onShowToast(
                              res.message || 'Pengajuan disetujui.',
                              res.ok ? 'success' : 'error'
                            );
                          }}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>ACC &amp; Tagih</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* KTP Preview Modal */}
      {previewKtpUri && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-lg p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1E293B]">Lampiran KTP Calon Penghuni</h3>
              <button
                type="button"
                onClick={() => setPreviewKtpUri(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isPdfFile(previewKtpUri) ? (
              <div className="p-6 rounded-xl bg-[#F9FAFB] border border-[#E2E8F0] text-center space-y-3">
                <FileText className="w-10 h-10 text-red-700 mx-auto" />
                <p className="text-sm font-bold text-[#1E293B]">Dokumen PDF KTP</p>
                <a
                  href={previewKtpUri}
                  download="ktp-calon-penghuni.pdf"
                  className="inline-block px-4 py-2 rounded-xl bg-[#6F5E4E] text-white text-xs font-bold"
                >
                  Unduh PDF
                </a>
              </div>
            ) : (
              <img
                src={previewKtpUri}
                alt="Lampiran KTP"
                className="w-full max-h-96 object-contain rounded-xl border border-[#E2E8F0] bg-[#F9FAFB]"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
