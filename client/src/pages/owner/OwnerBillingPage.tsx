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
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827] tracking-tight">
            Tagihan &amp; Kas Penghuni
          </h1>
          <p className="text-sm text-[#6B7280] mt-0.5">
            Verifikasi bukti transfer BCA VA / QRIS dan terbitkan tagihan bulanan baru
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Tagihan Baru</span>
        </button>
      </div>

      {/* Collection KPI Strip */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280]">Sudah Terverifikasi Lunas</p>
            <p className="font-display text-2xl font-extrabold text-[#047857] mt-1 tabular-nums">
              {formatRupiah(paidTotal)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280]">Menunggu Pembayaran / Verifikasi</p>
            <p className="font-display text-2xl font-extrabold text-[#B45309] mt-1 tabular-nums">
              {formatRupiah(unpaidTotal)}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold text-[#6B7280]">Rasio Penagihan</p>
            <p className="font-display text-2xl font-extrabold text-[#111827] mt-1 tabular-nums">
              {collectionPct}%
            </p>
          </div>
        </div>

        <div className="h-2 rounded-full bg-[#F3F4F6] overflow-hidden">
          <div
            style={{ width: `${collectionPct}%` }}
            className="h-full bg-[#10B981] rounded-full transition-all"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F4F2EE] w-fit">
        {(['Semua', 'Belum dibayar', 'Lunas'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilterTab(tab)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
              filterTab === tab ? 'bg-white text-[#111827] shadow-xs' : 'text-[#6B7280]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filteredInvoices.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-12 text-center">
          <Receipt className="w-8 h-8 text-[#6B7280] mx-auto mb-2" />
          <p className="font-display text-sm font-bold text-[#111827]">
            Tidak ada tagihan pada filter ini
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Data Table */}
          <div className="hidden md:block bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                  <th className="py-3.5 px-5">ID Tagihan</th>
                  <th className="py-3.5 px-4">Penghuni &amp; Properti</th>
                  <th className="py-3.5 px-4">Periode &amp; Tempo</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Nominal</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {filteredInvoices.map((inv) => {
                  const canVerify =
                    inv.status === 'Belum dibayar' || inv.status === 'Menunggu Verifikasi';
                  return (
                    <tr key={inv.invoiceId} className="hover:bg-[#F9FAFB] transition-colors">
                      <td className="py-4 px-5 font-mono-code text-xs font-semibold text-[#4B5563] whitespace-nowrap">
                        {inv.invoiceId}
                      </td>
                      <td className="py-4 px-4">
                        <p className="font-display font-bold text-[#111827]">
                          {inv.tenantName || 'Penghuni'}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          {inv.kosName} · Kamar {inv.roomNumber}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-xs text-[#4B5563] tabular-nums">
                        <p className="font-semibold text-[#111827]">{inv.period}</p>
                        <p className="text-[#6B7280]">Tempo {inv.dueDate}</p>
                      </td>
                      <td className="py-4 px-4">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="py-4 px-4 text-right font-display font-extrabold text-[#111827] tabular-nums whitespace-nowrap">
                        {formatRupiah(inv.totalAmount)}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {inv.paymentProofUri && (
                            <button
                              type="button"
                              onClick={() => setProofPreviewUri(inv.paymentProofUri)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] hover:bg-white text-xs font-semibold text-[#111827]"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#4B3F35]" />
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
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold whitespace-nowrap transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Konfirmasi Lunas</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Compact List */}
          <div className="md:hidden space-y-3">
            {filteredInvoices.map((inv) => {
              const canVerify =
                inv.status === 'Belum dibayar' || inv.status === 'Menunggu Verifikasi';
              return (
                <div
                  key={inv.invoiceId}
                  className="bg-white border border-[#E5E7EB] rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono-code text-xs text-[#6B7280]">{inv.invoiceId}</p>
                      <h3 className="font-display text-sm font-extrabold text-[#111827] mt-0.5">
                        {inv.tenantName || 'Penghuni'}
                      </h3>
                      <p className="text-xs text-[#6B7280]">
                        {inv.kosName} · Kamar {inv.roomNumber}
                      </p>
                    </div>
                    <StatusBadge status={inv.status} />
                  </div>
                  <div className="pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                    <p className="font-display text-base font-extrabold text-[#111827] tabular-nums">
                      {formatRupiah(inv.totalAmount)}
                    </p>
                    <div className="flex items-center gap-2">
                      {inv.paymentProofUri && (
                        <button
                          type="button"
                          onClick={() => setProofPreviewUri(inv.paymentProofUri)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-semibold"
                        >
                          Bukti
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
                          className="px-3 py-1.5 rounded-lg bg-[#10B981] text-white text-xs font-bold"
                        >
                          Lunas
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {proofPreviewUri && (
        <div className="fixed inset-0 z-50 bg-[#111827]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-md p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#111827]">
                Bukti Pembayaran Penghuni
              </h3>
              <button
                type="button"
                onClick={() => setProofPreviewUri(null)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={proofPreviewUri}
              alt="Bukti pembayaran"
              className="w-full max-h-96 object-contain rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]"
            />
          </div>
        </div>
      )}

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
    <div className="fixed inset-0 z-50 bg-[#111827]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#111827]">
            Buat Tagihan Penghuni
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Properti Kos
              </label>
              <select
                value={kosId}
                onChange={(e) => handleKosChange(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm bg-white"
              >
                {kosList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Nomor Kamar
              </label>
              <input
                type="text"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                required
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Nama Penghuni
              </label>
              <input
                type="text"
                value={tenantName}
                onChange={(e) => setTenantName(e.target.value)}
                placeholder="Nama penghuni"
                required
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Email Penghuni
              </label>
              <input
                type="email"
                value={tenantEmail}
                onChange={(e) => setTenantEmail(e.target.value)}
                placeholder="penghuni@email.com"
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Periode Tagihan
              </label>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Tanggal Jatuh Tempo
              </label>
              <input
                type="date"
                value={dueDateIso}
                onChange={(e) => setDueDateIso(e.target.value)}
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Sewa</label>
              <input
                type="number"
                value={rentAmount}
                onChange={(e) => setRentAmount(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Listrik</label>
              <input
                type="number"
                value={electricityFee}
                onChange={(e) => setElectricityFee(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Air</label>
              <input
                type="number"
                value={waterFee}
                onChange={(e) => setWaterFee(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">Laundry</label>
              <input
                type="number"
                value={laundryFee}
                onChange={(e) => setLaundryFee(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F4F2EE] flex items-center justify-between text-sm font-bold text-[#111827]">
            <span>Total Tagihan</span>
            <span className="font-display tabular-nums">
              {formatRupiah(rentAmount + electricityFee + waterFee + laundryFee)}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-bold"
            >
              Terbitkan Tagihan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
