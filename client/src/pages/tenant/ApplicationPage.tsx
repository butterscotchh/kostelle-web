import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileText,
  Trash2,
  Upload,
  X,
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

  // Camera capture modal state
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  if (!kos) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <p className="text-base font-bold text-[#1E293B]">Properti kos tidak ditemukan.</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'search' })}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#6F5E4E] text-white text-sm font-semibold"
        >
          Kembali ke Pencarian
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

  const openCamera = async () => {
    setCameraError(null);
    setShowCameraModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError(
        'Kamera tidak dapat diakses di perangkat atau izin ditolak. Silakan unggah file gambar/PDF KTP.'
      );
    }
  };

  const closeCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setShowCameraModal(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setKtpImageUri(canvas.toDataURL('image/jpeg', 0.85));
    }
    closeCamera();
  };

  const handleSubmit = (e: React.FormEvent) => {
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
    const res = submitApplication(kos.id, {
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
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12">
      <TenantBreadcrumb
        stepLabel="Formulir Pengajuan Sewa"
        onBack={() => onNavigate({ name: 'detail', kosId: kos.id })}
      />

      {/* 3-Step Indicator */}
      <div className="grid grid-cols-3 gap-2 mb-6 bg-white border border-[#E2E8F0] rounded-2xl p-3">
        {[
          { num: 1, label: 'Data Penyewa' },
          { num: 2, label: 'Durasi & Masuk' },
          { num: 3, label: 'KTP & Kirim' },
        ].map((step) => (
          <div key={step.num} className="flex items-center gap-2 justify-center">
            <span className="w-6 h-6 rounded-full bg-[#6F5E4E] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
              {step.num}
            </span>
            <span className="text-xs font-semibold text-[#1E293B] truncate">
              {step.label}
            </span>
          </div>
        ))}
      </div>

      {hasPendingApplicationForCurrentUser && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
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
            className="px-4 py-2 rounded-xl bg-amber-800 text-white text-xs font-bold whitespace-nowrap"
          >
            Lihat Status Sewa
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5"
        >
          <h1 className="text-lg font-extrabold text-[#1E293B]">Ajukan Sewa Kos</h1>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
              {errorMsg}
            </div>
          )}

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Nama Lengkap Sesuai KTP
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Email Aktif
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrorMsg(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-2">
                Durasi Sewa
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DURATIONS.map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => setRentalDuration(dur)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors ${
                      rentalDuration === dur
                        ? 'bg-[#6F5E4E] text-white border-[#6F5E4E]'
                        : 'bg-white text-[#1E293B] border-[#E2E8F0] hover:bg-slate-50'
                    }`}
                  >
                    {dur}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Tanggal Mulai Masuk
              </label>
              <input
                type="date"
                value={startDateIso}
                onChange={(e) => setStartDateIso(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E] tabular-nums"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Catatan untuk Pemilik Kos (Opsional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Mohon kamar lantai 2 dekat jendela..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#6F5E4E]"
              />
            </div>

            {/* KTP Upload */}
            <div className="pt-1">
              <label className="block text-xs font-semibold text-[#1E293B] mb-2">
                Lampiran KTP (Foto atau PDF)
              </label>
              <div className="flex flex-wrap gap-2.5">
                <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#1E293B] cursor-pointer">
                  <Upload className="w-4 h-4 text-[#6F5E4E]" />
                  <span>Unggah File / PDF</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleFilePick}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={openCamera}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#1E293B]"
                >
                  <Camera className="w-4 h-4 text-[#6F5E4E]" />
                  <span>Ambil Foto Kamera</span>
                </button>
              </div>

              {ktpImageUri && (
                <div className="mt-3 p-3 rounded-xl bg-[#F9FAFB] border border-[#E2E8F0] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {isPdfFile(ktpImageUri) ? (
                      <div className="w-10 h-10 rounded-lg bg-red-50 text-red-700 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                    ) : (
                      <img
                        src={ktpImageUri}
                        alt="Pratinjau KTP"
                        className="w-14 h-10 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1E293B] truncate">
                        {extractFileName(ktpImageUri)}
                      </p>
                      <p className="text-[11px] text-[#10B981] font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Siap dilampirkan
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setKtpImageUri('')}
                    className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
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
            className="w-full py-3.5 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-bold transition-colors"
          >
            Kirim Pengajuan Sewa
          </button>
        </form>

        {/* Summary Card */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#1E293B]">Ringkasan Properti</h2>
            <div>
              <p className="text-base font-extrabold text-[#1E293B]">{kos.name}</p>
              <p className="text-xs text-[#64748B] mt-0.5">{kos.address}</p>
              <p className="text-xs font-semibold text-[#6F5E4E] mt-1">
                Tipe {kos.roomType} · Sisa {kos.availableRooms} kamar
              </p>
            </div>

            <div className="border-t border-[#E2E8F0] pt-3 space-y-2 text-xs">
              <div className="flex justify-between text-[#64748B]">
                <span>Sewa kamar / bulan</span>
                <span className="font-semibold text-[#1E293B] tabular-nums">
                  {formatRupiah(kos.priceInt)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Listrik + Air + Laundry (5kg)</span>
                <span className="font-semibold text-[#1E293B] tabular-nums">
                  {formatRupiah(kos.electricityFee + kos.waterFee + kos.laundryFee)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#E2E8F0] flex justify-between text-sm font-extrabold text-[#1E293B]">
                <span>Total per Bulan</span>
                <span className="text-[#6F5E4E] tabular-nums">
                  {formatRupiah(getKosTotalWithLaundry(kos))}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Camera Modal */}
      {showCameraModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1E293B]">Ambil Foto KTP</h3>
              <button
                type="button"
                onClick={closeCamera}
                className="p-1 rounded-lg text-[#64748B] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cameraError ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {cameraError}
              </div>
            ) : (
              <>
                <div className="rounded-xl overflow-hidden bg-black aspect-[4/3]">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="w-full py-3 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-sm font-bold"
                >
                  Ambil Gambar
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
