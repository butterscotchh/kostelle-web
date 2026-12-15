import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Trash2,
  Upload,
} from 'lucide-react';
import { useKostella } from '../../context/KostellaContext';
import { AppRoute } from '../../types/kostelle';
import {
  extractFileName,
  formatRupiah,
  formatShortDate,
  getKosTotalWithLaundry,
  isPdfFile,
  parseIsoDateOrToday,
  todayIsoDate,
  validateEmail,
  validateFullName,
} from '../../utils/formatters';
import { TenantBreadcrumb } from '../../components/AppNavigation';

interface ApplicationPageProps {
  kosId: number;
  onNavigate: (route: AppRoute) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const DURATIONS = ['1 Bulan', '3 Bulan', '6 Bulan', '12 Bulan'];

export const ApplicationPage: React.FC<ApplicationPageProps> = ({
  kosId,
  onNavigate,
  onShowToast,
}) => {
  const {
    getKosById,
    userSession,
    hasPendingApplicationForCurrentUser,
    submitApplication,
  } = useKostella();

  const kos = getKosById(kosId);

  const [fullName, setFullName] = useState(userSession.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(userSession.phoneNumber || '');
  const [email, setEmail] = useState(userSession.email || '');
  const [rentalDuration, setRentalDuration] = useState('6 Bulan');
  const [startDateIso, setStartDateIso] = useState(todayIsoDate());
  const [notes, setNotes] = useState('');
  const [ktpImageUri, setKtpImageUri] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!kos) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="font-display text-lg font-bold text-[#111827]">
          Properti kos tidak ditemukan.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'search' })}
          className="mt-4 px-5 py-2.5 rounded-lg bg-[#4B3F35] text-white text-sm font-semibold"
        >
          Kembali ke Katalog
        </button>
      </div>
    );
  }

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setKtpImageUri(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameErr = validateFullName(fullName);
    if (nameErr) {
      setErrorMsg(nameErr);
      return;
    }
    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length < 9) {
      setErrorMsg('Nomor telepon minimal 9 digit.');
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }

    const startDate = formatShortDate(parseIsoDateOrToday(startDateIso));
    const res = await submitApplication(kos.id, {
      fullName,
      phoneNumber,
      email,
      rentalDuration,
      startDate,
      startDateIso,
      notes,
      ktpImageUri,
    });

    if (!res.ok) {
      setErrorMsg(res.message || 'Pengajuan gagal dikirim.');
      return;
    }

    onShowToast(res.message || 'Pengajuan sewa berhasil dikirim.', 'success');
    onNavigate({ name: 'rentalStatus' });
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12">
      <TenantBreadcrumb
        stepLabel="Formulir Pengajuan Sewa"
        onBack={() => onNavigate({ name: 'detail', kosId: kos.id })}
      />

      {/* Step Bar */}
      <div className="grid grid-cols-3 gap-2 mb-6 bg-white border border-[#E5E7EB] rounded-xl p-3.5">
        {[
          { num: 1, label: 'Data Penyewa' },
          { num: 2, label: 'Durasi & Tanggal Masuk' },
          { num: 3, label: 'Lampiran KTP & Kirim' },
        ].map((step) => (
          <div key={step.num} className="flex items-center gap-2.5 justify-center">
            <span className="w-6 h-6 rounded-full bg-[#4B3F35] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
              {step.num}
            </span>
            <span className="text-xs font-semibold text-[#111827] truncate">{step.label}</span>
          </div>
        ))}
      </div>

      {hasPendingApplicationForCurrentUser && (
        <div className="mb-6 p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[#92400E]">
            <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Pengajuan Aktif Masih Pending</p>
              <p className="text-xs mt-0.5">
                Anda hanya dapat mengajukan satu sewa pada satu waktu hingga dikonfirmasi atau
                dibatalkan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'rentalStatus' })}
            className="px-4 py-2 rounded-lg bg-[#92400E] text-white text-xs font-bold whitespace-nowrap"
          >
            Lihat Status Sewa
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5"
        >
          <h1 className="font-display text-xl font-extrabold text-[#111827]">
            Ajukan Sewa Kamar
          </h1>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C]">
              {errorMsg}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Nama Lengkap Sesuai KTP
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="081234567890"
                  className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1">
                  Email Aktif
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrorMsg(null);
                  }}
                  className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-2">
                Durasi Sewa
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DURATIONS.map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => setRentalDuration(dur)}
                    className={`h-10 px-3 rounded-lg text-xs font-bold border transition-colors ${
                      rentalDuration === dur
                        ? 'bg-[#4B3F35] text-white border-[#4B3F35]'
                        : 'bg-white text-[#111827] border-[#E5E7EB] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    {dur}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Tanggal Mulai Masuk
              </label>
              <input
                type="date"
                value={startDateIso}
                onChange={(e) => setStartDateIso(e.target.value)}
                className="w-full h-10 px-3.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35] tabular-nums"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Catatan untuk Pemilik Kos (Opsional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Mohon kamar lantai 2 dekat jendela..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B3F35]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-2">
                Lampiran KTP (Foto atau PDF)
              </label>
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827] cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-[#4B3F35]" />
                <span>Unggah Foto / PDF KTP</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFilePick}
                  className="hidden"
                />
              </label>

              {ktpImageUri && (
                <div className="mt-3 p-3 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {isPdfFile(ktpImageUri) ? (
                      <div className="w-10 h-10 rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                    ) : (
                      <img
                        src={ktpImageUri}
                        alt="Pratinjau KTP"
                        className="w-14 h-10 rounded-md object-cover border border-[#E5E7EB] shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111827] truncate">
                        {extractFileName(ktpImageUri)}
                      </p>
                      <p className="text-[11px] text-[#047857] font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Siap dilampirkan
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setKtpImageUri('')}
                    className="p-1.5 rounded-lg text-[#B91C1C] hover:bg-[#FEF2F2]"
                    aria-label="Hapus lampiran KTP"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={hasPendingApplicationForCurrentUser || kos.availableRooms <= 0}
            className="w-full h-11 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:bg-[#D1D5DB] disabled:cursor-not-allowed text-white text-sm font-bold transition-colors"
          >
            Kirim Pengajuan Sewa
          </button>
        </form>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-sm font-bold text-[#111827]">
              Ringkasan Properti Dipilih
            </h2>
            <div>
              <p className="font-display text-lg font-extrabold text-[#111827]">{kos.name}</p>
              <p className="text-xs text-[#6B7280] mt-0.5">{kos.address}</p>
              <p className="text-xs font-semibold text-[#047857] mt-1.5">
                Kos {kos.roomType} · Sisa {kos.availableRooms} kamar
              </p>
            </div>

            <div className="border-t border-[#E5E7EB] pt-4 space-y-2.5 text-xs">
              <div className="flex justify-between text-[#4B5563]">
                <span>Sewa kamar / bulan</span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {formatRupiah(kos.priceInt)}
                </span>
              </div>
              <div className="flex justify-between text-[#4B5563]">
                <span>Listrik + Air + Laundry (5kg)</span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {formatRupiah(kos.electricityFee + kos.waterFee + kos.laundryFee)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E5E7EB] flex justify-between text-sm font-extrabold text-[#111827]">
                <span>Estimasi Total / Bulan</span>
                <span className="font-display text-base text-[#4B3F35] tabular-nums">
                  {formatRupiah(getKosTotalWithLaundry(kos))}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
