import React, { useMemo, useState } from 'react';
import { CheckCircle2, Eye, Plus, Receipt, X } from 'lucide-react';
import { CreateOwnerInvoicePayload, useKostella } from '../../context/KostellaContext';
import {
  formatRupiah,
  formatShortDate,
  formatShortMonthYear,
  parseIsoDateOrToday,
  todayIsoDate,
} from '../../utils/formatters';
import { StatusBadge } from '../../components/SharedWidgets';

interface OwnerBillingPageProps {
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const OwnerBillingPage: React.FC<OwnerBillingPageProps> = ({ onShowToast }) => {
  const { kosList, invoices, createOwnerInvoice, verifyInvoicePaidByOwner } = useKostella();

  const [filterTab, setFilterTab] = useState<'Semua' | 'Belum dibayar' | 'Lunas'>('Semua');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [proofPreviewUri, setProofPreviewUri] = useState<string | null>(null);

  const paidTotal = useMemo(
    () =>
      invoices
        .filter((i) => i.status === 'Lunas')
        .reduce((sum, i) => sum + i.totalAmount, 0),
    [invoices]
  );

  const unpaidTotal = useMemo(
    () =>
      invoices
        .filter(
          (i) => i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi'
        )
        .reduce((sum, i) => sum + i.totalAmount, 0),
    [invoices]
  );

  const collectionPct = useMemo(() => {
    const grand = paidTotal + unpaidTotal;
    return grand > 0 ? Math.round((paidTotal / grand) * 100) : 0;
  }, [paidTotal, unpaidTotal]);

  const filteredInvoices = useMemo(() => {
    if (filterTab === 'Belum dibayar') {
      return invoices.filter(
        (i) => i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi'
      );
    }
    if (filterTab === 'Lunas') {
      return invoices.filter((i) => i.status === 'Lunas');
    }
    return invoices;
  }, [filterTab, invoices]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E293B] tracking-tight">
            Tagihan Penghuni
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Verifikasi bukti transfer penghuni dan terbitkan tagihan bulanan baru
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs sm:text-sm font-bold whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Tagihan Penghuni</span>
        </button>
      </div>

      {/* Summary Card + Progress Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-xs font-semibold text-[#64748B]">Sudah Lunas</p>
            <p className="text-xl font-extrabold text-[#065F46] mt-0.5 tabular-nums">
              {formatRupiah(paidTotal)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#64748B]">Menunggu Pembayaran</p>
            <p className="text-xl font-extrabold text-[#B7791F] mt-0.5 tabular-nums">
              {formatRupiah(unpaidTotal)}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold text-[#64748B]">Rasio Penagihan</p>
            <p className="text-xl font-extrabold text-[#1E293B] mt-0.5 tabular-nums">
              {collectionPct}%
            </p>
          </div>
        </div>

        <div className="h-2.5 rounded-full bg-[#EFEAE4] overflow-hidden">
          <div
            style={{ width: `${collectionPct}%` }}
            className="h-full bg-[#10B981] rounded-full transition-all"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#EFEAE4] w-fit">
        {(['Semua', 'Belum dibayar', 'Lunas'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilterTab(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              filterTab === tab ? 'bg-white text-[#1E293B] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Invoice List */}
      {filteredInvoices.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center">
          <Receipt className="w-8 h-8 text-[#64748B] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#1E293B]">Tidak ada tagihan pada filter ini</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredInvoices.map((inv) => {
            const canVerify =
              inv.status === 'Belum dibayar' || inv.status === 'Menunggu Verifikasi';

            return (
              <div
                key={inv.invoiceId}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#64748B] tabular-nums">
                        {inv.invoiceId}
                      </p>
                      <h3 className="text-base font-extrabold text-[#1E293B]">
                        {inv.tenantName || 'Penghuni'}
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        {inv.kosName} · Kamar {inv.roomNumber}
                      </p>
                    </div>
                    <StatusBadge status={inv.status} />
                  </div>

                  <p className="text-xs text-[#64748B] tabular-nums">
                    {inv.period} · Jatuh tempo {inv.dueDate}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                  <p className="text-lg font-extrabold text-[#1E293B] tabular-nums">
                    {formatRupiah(inv.totalAmount)}
                  </p>

                  <div className="flex items-center gap-2">
                    {inv.paymentProofUri && (
                      <button
                        type="button"
                        onClick={() => setProofPreviewUri(inv.paymentProofUri)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#1E293B]"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#6F5E4E]" />
                        <span>Bukti</span>
                      </button>
                    )}

                    {canVerify && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await verifyInvoicePaidByOwner(inv.invoiceId);
                          onShowToast(
                            res.message || 'Tagihan dikonfirmasi lunas.',
                            res.ok ? 'success' : 'error'
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-[#065F46] text-white text-xs font-bold whitespace-nowrap transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Konfirmasi Lunas</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Proof Preview Modal */}
      {proofPreviewUri && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1E293B]">Bukti Pembayaran Penghuni</h3>
              <button
                type="button"
                onClick={() => setProofPreviewUri(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={proofPreviewUri}
              alt="Bukti pembayaran"
              className="w-full max-h-96 object-contain rounded-xl border border-[#E2E8F0] bg-[#F9FAFB]"
            />
          </div>
        </div>
      )}

      {/* Create Bill Modal */}
      {showCreateModal && (
        <CreateBillModal
          kosList={kosList}
          onClose={() => setShowCreateModal(false)}
          onSubmit={async (payload) => {
            const res = await createOwnerInvoice(payload);
            if (res.ok) setShowCreateModal(false);
            onShowToast(
              res.message || 'Tagihan diterbitkan.',
              res.ok ? 'success' : 'error'
            );
          }}
        />
      )}
    </div>
  );
};

const CreateBillModal: React.FC<{
  kosList: ReturnType<typeof useKostella>['kosList'];
  onClose: () => void;
  onSubmit: (payload: CreateOwnerInvoicePayload) => void;
}> = ({ kosList, onClose, onSubmit }) => {
  const defaultKos = kosList[0];
  const [kosId, setKosId] = useState(defaultKos?.id || 1);
  const [roomNumber, setRoomNumber] = useState('A-01');
  const [tenantName, setTenantName] = useState('');
  const [tenantEmail, setTenantEmail] = useState('');
  const [dueDateIso, setDueDateIso] = useState(todayIsoDate());
  const [period, setPeriod] = useState(formatShortMonthYear(new Date()));
  const [rentAmount, setRentAmount] = useState(defaultKos?.priceInt || 1200000);
  const [electricityFee, setElectricityFee] = useState(defaultKos?.electricityFee || 100000);
  const [waterFee, setWaterFee] = useState(defaultKos?.waterFee || 50000);
  const [laundryFee, setLaundryFee] = useState(defaultKos?.laundryFee || 75000);

  const handleKosChange = (nextId: number) => {
    setKosId(nextId);
    const k = kosList.find((item) => item.id === nextId);
    if (k) {
      setRentAmount(k.priceInt);
      setElectricityFee(k.electricityFee);
      setWaterFee(k.waterFee);
      setLaundryFee(k.laundryFee);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dueDate = formatShortDate(parseIsoDateOrToday(dueDateIso));
    onSubmit({
      kosId,
      roomNumber,
      tenantName,
      tenantEmail,
      period,
      dueDate,
      dueDateIso,
      rentAmount,
      electricityFee,
      waterFee,
      laundryFee,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="text-base font-bold text-[#1E293B]">Buat Tagihan Penghuni</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Properti Kos
              </label>
              <select
                value={kosId}
                onChange={(e) => handleKosChange(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white"
              >
                {kosList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Nomor Kamar
              </label>
              <input
                type="text"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Nama Penghuni
              </label>
              <input
                type="text"
                value={tenantName}
                onChange={(e) => setTenantName(e.target.value)}
                placeholder="Nama penghuni"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Email Penghuni
              </label>
              <input
                type="email"
                value={tenantEmail}
                onChange={(e) => setTenantEmail(e.target.value)}
                placeholder="penghuni@email.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Periode Tagihan
              </label>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Tanggal Jatuh Tempo
              </label>
              <input
                type="date"
                value={dueDateIso}
                onChange={(e) => setDueDateIso(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Sewa
              </label>
              <input
                type="number"
                value={rentAmount}
                onChange={(e) => setRentAmount(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Listrik
              </label>
              <input
                type="number"
                value={electricityFee}
                onChange={(e) => setElectricityFee(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Air
              </label>
              <input
                type="number"
                value={waterFee}
                onChange={(e) => setWaterFee(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Laundry
              </label>
              <input
                type="number"
                value={laundryFee}
                onChange={(e) => setLaundryFee(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#EFEAE4] flex items-center justify-between text-sm font-bold text-[#1E293B]">
            <span>Total Tagihan</span>
            <span className="tabular-nums">
              {formatRupiah(rentAmount + electricityFee + waterFee + laundryFee)}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#64748B]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs font-bold"
            >
              Terbitkan Tagihan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
