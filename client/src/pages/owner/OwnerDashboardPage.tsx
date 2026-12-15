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

  const activeRooms = useMemo(() => roomUnits.filter((r) => !r.isDeleted), [roomUnits]);
  const totalRooms = activeRooms.length;
  const occupiedRooms = activeRooms.filter((r) => r.isOccupied).length;
  const availableRooms = Math.max(0, totalRooms - occupiedRooms);
  const occupancyPct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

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
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827] tracking-tight">
            Ringkasan Properti &amp; Sewa
          </h1>
          <p className="text-sm text-[#6B7280] mt-0.5">
            Pantau pemasukan, tingkat okupansi {kosList.length} properti, dan pengajuan masuk
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'ownerManageRooms' })}
            className="px-4 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F9FAFB] text-xs font-bold text-[#111827]"
          >
            Kelola Kamar
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'ownerBilling' })}
            className="px-4 py-2 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-bold"
          >
            Tagihan Penghuni
          </button>
        </div>
      </div>

      {/* 4-Column SaaS KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#4B3F35] text-white rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#D1D5DB]">
            <span>Pemasukan Lunas</span>
            <TrendingUp className="w-4 h-4 text-[#10B981]" />
          </div>
          <div>
            <p className="font-display text-2xl font-extrabold tabular-nums">
              {formatRupiah(verifiedRevenue)}
            </p>
            <p className="text-[11px] text-[#D1D5DB] mt-1 tabular-nums">
              Tertunda: {formatRupiah(pendingRevenue)}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
            <span>Okupansi Unit</span>
            <Users className="w-4 h-4 text-[#10B981]" />
          </div>
          <div>
            <p className="font-display text-2xl font-extrabold text-[#111827] tabular-nums">
              {occupancyPct}%{' '}
              <span className="text-sm font-semibold text-[#6B7280]">
                ({occupiedRooms}/{totalRooms})
              </span>
            </p>
            <p className="text-[11px] text-[#047857] font-semibold mt-1 tabular-nums">
              {availableRooms} kamar siap huni
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
            <span>Total Properti</span>
            <Building2 className="w-4 h-4 text-[#4B3F35]" />
          </div>
          <div>
            <p className="font-display text-2xl font-extrabold text-[#111827] tabular-nums">
              {kosList.length} Kos
            </p>
            <p className="text-[11px] text-[#6B7280] mt-1 tabular-nums">
              {totalRooms} total unit kamar aktif
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
            <span>Menunggu Persetujuan</span>
            <Clock className="w-4 h-4 text-[#B45309]" />
          </div>
          <div>
            <p className="font-display text-2xl font-extrabold text-[#B45309] tabular-nums">
              {pendingAppCount}
            </p>
            <p className="text-[11px] text-[#6B7280] mt-1">
              {pendingAppCount > 0 ? 'Perlu persetujuan Anda' : 'Semua pengajuan selesai'}
            </p>
          </div>
        </div>
      </div>

      {/* Main Workspace Split: Cashflow Left + Incoming Applications Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Cashflow Chart */}
        <section className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#111827]">
                Arus Kas 4 Bulan Terakhir
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Berdasarkan tagihan berstatus Lunas
              </p>
            </div>
            <span className="font-display text-xs font-bold text-[#047857] tabular-nums">
              {formatRupiah(verifiedRevenue)}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-3 items-end h-52 pt-6 px-1 border-b border-[#E5E7EB] pb-4">
            {monthlyCashflow.map((item) => (
              <div key={item.label} className="flex flex-col items-center h-full justify-end gap-2">
                <span className="text-[11px] font-bold text-[#111827] tabular-nums text-center">
                  {item.total > 0 ? formatRupiah(item.total) : 'Rp0'}
                </span>
                <div className="w-full max-w-[52px] flex-1 flex items-end">
                  <div
                    style={{ height: `${item.heightPct}%` }}
                    className={`w-full rounded-t-lg transition-all ${
                      item.total > 0 ? 'bg-[#10B981]' : 'bg-[#F3F4F6]'
                    }`}
                  />
                </div>
                <span className="text-xs font-semibold text-[#6B7280]">{item.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Incoming Rental Applications Queue */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#111827]">
                Pengajuan Sewa Masuk
              </h2>
              <p className="text-xs text-[#6B7280]">
                Tinjau lampiran KTP dan setujui pengajuan untuk menerbitkan tagihan otomatis
              </p>
            </div>
          </div>

          {sortedApplications.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center text-sm text-[#6B7280]">
              Belum ada pengajuan sewa masuk.
            </div>
          ) : (
            <div className="bg-white border border-[#E5E7EB] rounded-xl divide-y divide-[#E5E7EB]">
              {sortedApplications.map((app) => {
                const isPending = isPendingApplicationStatus(app.status);
                return (
                  <div key={app.id} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-code text-xs font-semibold text-[#6B7280]">
                            {app.id}
                          </span>
                          <StatusBadge status={app.status} />
                        </div>
                        <h3 className="font-display text-base font-extrabold text-[#111827] mt-1">
                          {app.fullName}
                        </h3>
                        <p className="text-xs text-[#6B7280]">
                          {app.phoneNumber} · {app.email}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-xs font-bold text-[#111827]">
                          {app.kosName} · Kamar {app.roomNumber}
                        </p>
                        <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                          Mulai {app.startDate} · {app.rentalDuration}
                        </p>
                      </div>
                    </div>

                    {app.notes && (
                      <p className="text-xs text-[#4B5563] bg-[#F8F9FA] px-3 py-2 rounded-lg border border-[#E5E7EB] italic">
                        &ldquo;{app.notes}&rdquo;
                      </p>
                    )}

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      {app.ktpImageUri ? (
                        <button
                          type="button"
                          onClick={() => setPreviewKtpUri(app.ktpImageUri)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827]"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#4B3F35]" />
                          <span>Lihat KTP</span>
                        </button>
                      ) : (
                        <span className="text-xs text-[#6B7280]">Tanpa lampiran KTP</span>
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
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] text-xs font-bold"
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
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Setujui &amp; Tagih</span>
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
      </div>

      {previewKtpUri && (
        <div className="fixed inset-0 z-50 bg-[#111827]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-lg p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#111827]">
                Lampiran KTP Calon Penghuni
              </h3>
              <button
                type="button"
                onClick={() => setPreviewKtpUri(null)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isPdfFile(previewKtpUri) ? (
              <div className="p-6 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-center space-y-3">
                <FileText className="w-10 h-10 text-[#B91C1C] mx-auto" />
                <p className="font-display text-sm font-bold text-[#111827]">Dokumen PDF KTP</p>
                <a
                  href={previewKtpUri}
                  download="ktp-calon-penghuni.pdf"
                  className="inline-block px-4 py-2 rounded-lg bg-[#4B3F35] text-white text-xs font-bold"
                >
                  Unduh PDF
                </a>
              </div>
            ) : (
              <img
                src={previewKtpUri}
                alt="Lampiran KTP"
                className="w-full max-h-96 object-contain rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
