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
        <p className="font-display text-lg font-bold text-[#111827]">Tagihan tidak ditemukan.</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'notifications' })}
          className="mt-4 px-5 py-2.5 rounded-lg bg-[#4B3F35] text-white text-sm font-semibold"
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

  const handlePaySubmit = async () => {
    if (!canSubmit || isSubmitting) return;
    setIsSubmitting(true);
    const methodLabel = paymentMethod === 'VA' ? 'BCA Virtual Account' : 'QRIS';
    const res = await submitInvoicePayment(invoice.invoiceId, proofUri, methodLabel);
    setIsSubmitting(false);
    onShowToast(
      res.message || 'Konfirmasi pembayaran terkirim.',
      res.ok ? 'success' : 'error'
    );
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12">
      <TenantBreadcrumb
        stepLabel="Pembayaran Tagihan"
        onBack={() => onNavigate({ name: 'notifications' })}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div
            className={`rounded-xl p-4 sm:p-5 border flex items-center justify-between gap-3 ${
              isPaid
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                : isVerifying
                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                : isCanceled
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                : 'bg-white border-[#E5E7EB] text-[#111827]'
            }`}
          >
            <div>
              <p className="text-xs font-semibold opacity-80">Nomor Tagihan</p>
              <p className="font-mono-code text-base font-bold">{invoice.invoiceId}</p>
            </div>
            <StatusBadge status={invoice.status} />
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Pilih Metode Pembayaran
            </h2>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F2EE]">
              <button
                type="button"
                onClick={() => setPaymentMethod('VA')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold transition-all ${
                  paymentMethod === 'VA'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#6B7280]'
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
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#6B7280]'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>QRIS</span>
              </button>
            </div>

            {paymentMethod === 'VA' ? (
              <div className="p-4 sm:p-5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] space-y-3">
                <p className="text-xs font-semibold text-[#6B7280]">
                  Nomor Virtual Account BCA (Rekening Resmi Kostelle)
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono-code text-xl font-bold tracking-wide text-[#111827]">
                    {invoice.vaNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyVa}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs font-bold transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Kode</span>
                  </button>
                </div>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Lakukan transfer sesuai nominal tagihan melalui m-BCA, ATM BCA, atau internet
                  banking, lalu kirimkan konfirmasi pembayaran di bawah ini.
                </p>
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-center space-y-3">
                <p className="text-xs font-semibold text-[#6B7280]">
                  Pindai Kode QRIS menggunakan BCA Mobile, GoPay, OVO, Dana, atau ShopeePay
                </p>
                <div className="max-w-[240px] mx-auto bg-white p-3 rounded-xl border border-[#E5E7EB]">
                  <img
                    src="/images/qris.jpeg"
                    alt="QRIS Kostelle"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto rounded-lg object-contain"
                  />
                </div>
                <p className="font-display text-sm font-bold text-[#111827] tabular-nums">
                  Nominal: {formatRupiah(invoice.totalAmount)}
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-[#E5E7EB] space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#111827]">
                  Bukti Pembayaran (Opsional)
                </label>
                {canSubmit && (
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827] cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#4B3F35]" />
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
                <div className="relative rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#F8F9FA] p-2">
                  <img
                    src={displayedProof}
                    alt="Bukti pembayaran"
                    className="max-h-52 w-full object-contain rounded-lg"
                  />
                  {canSubmit && proofUri && (
                    <button
                      type="button"
                      onClick={() => setProofUri('')}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/95 text-[#B91C1C] shadow"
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
                className="w-full h-11 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-white text-sm font-bold transition-colors"
              >
                {isSubmitting ? 'Mengirim Konfirmasi...' : 'Kirim Konfirmasi Pembayaran'}
              </button>
            ) : (
              <div className="p-3.5 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] flex items-center gap-2 text-xs font-semibold text-[#111827]">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    isPaid ? 'text-[#10B981]' : 'text-[#B45309]'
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

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#6B7280]">Rincian Tagihan</p>
              <h3 className="font-display text-lg font-extrabold text-[#111827] mt-0.5">
                {invoice.kosName}
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Kamar {invoice.roomNumber} · {invoice.period}
              </p>
              <p className="text-xs font-semibold text-[#4B3F35] mt-1 tabular-nums">
                Jatuh tempo: {invoice.dueDate}
              </p>
            </div>

            <div className="border-t border-[#E5E7EB] pt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#4B5563]">
                <span>Sewa kamar</span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {formatRupiah(invoice.rentAmount)}
                </span>
              </div>
              <div className="flex justify-between text-[#4B5563]">
                <span>Listrik</span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {formatRupiah(invoice.electricityFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#4B5563]">
                <span>Air</span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {formatRupiah(invoice.waterFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#4B5563]">
                <span>Laundry (5 kg)</span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {formatRupiah(invoice.laundryFee)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E5E7EB] flex justify-between items-baseline">
                <span className="font-bold text-[#111827]">Total Tagihan</span>
                <span className="font-display text-xl font-extrabold text-[#4B3F35] tabular-nums">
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
