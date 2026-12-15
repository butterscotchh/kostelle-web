import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  QrCode,
  Trash2,
  Upload,
} from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute } from '../../types/kostelle';
import { formatRupiah } from '../../utils/formatters';
import { TenantBreadcrumb } from '../../components/AppNavigation';
import { StatusBadge } from '../../components/SharedWidgets';

interface PaymentPageProps {
  invoiceId?: string;
  onNavigate: (route: AppRoute) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const PaymentPage: React.FC<PaymentPageProps> = ({
  invoiceId,
  onNavigate,
  onShowToast,
}) => {
  const { invoices, userSession, submitInvoicePayment } = useKostella();

  const [paymentMethod, setPaymentMethod] = useState<'VA' | 'QRIS'>('VA');
  const [proofUri, setProofUri] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userEmail = userSession.email.trim().toLowerCase();

  const invoice = useMemo(() => {
    if (invoiceId) {
      return invoices.find((i) => i.invoiceId === invoiceId);
    }
    return (
      invoices.find(
        (i) =>
          i.tenantEmail.trim().toLowerCase() === userEmail &&
          (i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi')
      ) || invoices.find((i) => i.tenantEmail.trim().toLowerCase() === userEmail)
    );
  }, [invoiceId, invoices, userEmail]);

  if (!invoice) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <p className="text-base font-bold text-[#1E293B]">Tagihan tidak ditemukan.</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'notifications' })}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#6F5E4E] text-white text-sm font-semibold"
        >
          Kembali ke Tagihan
        </button>
      </div>
    );
  }

  const isPaid = invoice.status === 'Lunas';
  const isVerifying = invoice.status === 'Menunggu Verifikasi';
  const isCanceled = invoice.status === 'Dibatalkan';
  const canSubmit = !isPaid && !isVerifying && !isCanceled;
  const displayedProof = proofUri || invoice.paymentProofUri;

  const handleCopyVa = async () => {
    try {
      await navigator.clipboard.writeText(invoice.vaNumber.replace(/\s+/g, ''));
      onShowToast('Nomor Virtual Account BCA berhasil disalin.', 'success');
    } catch {
      onShowToast(`Kode VA: ${invoice.vaNumber}`, 'info');
    }
  };

  const handleProofPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProofUri(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePaySubmit = () => {
    if (!canSubmit || isSubmitting) return;
    setIsSubmitting(true);
    setTimeout(() => {
      const methodLabel = paymentMethod === 'VA' ? 'BCA Virtual Account' : 'QRIS';
      const res = submitInvoicePayment(invoice.invoiceId, proofUri, methodLabel);
      setIsSubmitting(false);
      onShowToast(
        res.message || 'Konfirmasi pembayaran terkirim.',
        res.ok ? 'success' : 'error'
      );
    }, 350);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12">
      <TenantBreadcrumb
        stepLabel="Pembayaran Tagihan"
        onBack={() => onNavigate({ name: 'notifications' })}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Payment Methods & Proof */}
        <div className="lg:col-span-7 space-y-5">
          {/* Status Banner */}
          <div
            className={`rounded-2xl p-4 border flex items-center justify-between gap-3 ${
              isPaid
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : isVerifying
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : isCanceled
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-white border-[#E2E8F0] text-[#1E293B]'
            }`}
          >
            <div>
              <p className="text-xs font-semibold opacity-80">Nomor Tagihan</p>
              <p className="text-base font-extrabold tabular-nums">{invoice.invoiceId}</p>
            </div>
            <StatusBadge status={invoice.status} />
          </div>

          {/* Method Tabs */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-5">
            <h2 className="text-base font-bold text-[#1E293B]">Pilih Metode Pembayaran</h2>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#EFEAE4]">
              <button
                type="button"
                onClick={() => setPaymentMethod('VA')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold transition-all ${
                  paymentMethod === 'VA'
                    ? 'bg-white text-[#1E293B] shadow-xs'
                    : 'text-[#64748B]'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>BCA Virtual Account</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('QRIS')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold transition-all ${
                  paymentMethod === 'QRIS'
                    ? 'bg-white text-[#1E293B] shadow-xs'
                    : 'text-[#64748B]'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>QRIS</span>
              </button>
            </div>

            {paymentMethod === 'VA' ? (
              <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#E2E8F0] space-y-3">
                <p className="text-xs font-semibold text-[#64748B]">
                  Nomor Virtual Account BCA (Kostelle Properti)
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-lg font-extrabold tracking-wide text-[#1E293B] tabular-nums">
                    {invoice.vaNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyVa}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EFEAE4] hover:bg-[#E2D9CE] text-[#534538] text-xs font-bold transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Kode</span>
                  </button>
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Transfer sesuai total tagihan melalui m-BCA, ATM BCA, atau internet banking, lalu
                  kirim konfirmasi pembayaran di bawah ini.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#E2E8F0] text-center space-y-3">
                <p className="text-xs font-semibold text-[#64748B]">
                  Pindai Kode QRIS menggunakan BCA Mobile, GoPay, OVO, Dana, atau ShopeePay
                </p>
                <div className="max-w-[240px] mx-auto bg-white p-3 rounded-2xl border border-[#E2E8F0]">
                  <img
                    src="/images/qris.jpeg"
                    alt="QRIS Kostelle"
                    className="w-full h-auto rounded-xl object-contain"
                  />
                </div>
                <p className="text-xs font-bold text-[#1E293B] tabular-nums">
                  Nominal: {formatRupiah(invoice.totalAmount)}
                </p>
              </div>
            )}

            {/* Proof Upload */}
            <div className="pt-2 border-t border-[#E2E8F0] space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#1E293B]">
                  Bukti Pembayaran (Opsional)
                </label>
                {canSubmit && (
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#1E293B] cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#6F5E4E]" />
                    <span>Unggah Bukti</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofPick}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {displayedProof && (
                <div className="relative rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F9FAFB] p-2">
                  <img
                    src={displayedProof}
                    alt="Bukti pembayaran"
                    className="max-h-52 w-full object-contain rounded-lg"
                  />
                  {canSubmit && proofUri && (
                    <button
                      type="button"
                      onClick={() => setProofUri('')}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/90 text-red-700 shadow"
                      aria-label="Hapus bukti"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {canSubmit ? (
              <button
                type="button"
                onClick={handlePaySubmit}
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] disabled:opacity-60 text-white text-sm font-bold transition-colors"
              >
                {isSubmitting ? 'Mengirim Konfirmasi...' : 'Kirim Pembayaran'}
              </button>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#F9FAFB] border border-[#E2E8F0] flex items-center gap-2 text-xs font-semibold text-[#1E293B]">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    isPaid ? 'text-[#10B981]' : 'text-[#B7791F]'
                  }`}
                />
                <span>
                  {isPaid
                    ? 'Pembayaran untuk tagihan ini telah diverifikasi Lunas.'
                    : isVerifying
                    ? 'Konfirmasi Anda sedang menunggu verifikasi pemilik kos.'
                    : 'Tagihan ini telah dibatalkan.'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Invoice Breakdown */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#64748B]">Rincian Tagihan</p>
              <h3 className="text-lg font-extrabold text-[#1E293B] mt-0.5">
                {invoice.kosName}
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Kamar {invoice.roomNumber} · {invoice.period}
              </p>
              <p className="text-xs font-semibold text-[#6F5E4E] mt-1 tabular-nums">
                Jatuh tempo: {invoice.dueDate}
              </p>
            </div>

            <div className="border-t border-[#E2E8F0] pt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#64748B]">
                <span>Sewa kamar</span>
                <span className="font-semibold text-[#1E293B] tabular-nums">
                  {formatRupiah(invoice.rentAmount)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Listrik</span>
                <span className="font-semibold text-[#1E293B] tabular-nums">
                  {formatRupiah(invoice.electricityFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Air</span>
                <span className="font-semibold text-[#1E293B] tabular-nums">
                  {formatRupiah(invoice.waterFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Laundry (5 kg)</span>
                <span className="font-semibold text-[#1E293B] tabular-nums">
                  {formatRupiah(invoice.laundryFee)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E2E8F0] flex justify-between items-baseline">
                <span className="font-bold text-[#1E293B]">Total Tagihan</span>
                <span className="text-xl font-extrabold text-[#6F5E4E] tabular-nums">
                  {formatRupiah(invoice.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
