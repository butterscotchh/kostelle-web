# Kostelle — Web Application (React + TypeScript + Vite)

Kostelle is a web marketplace for boarding houses (*kos*) and end-to-end rental management, rewritten as a responsive React + TypeScript + Vite application from the original Android project (`Kostelle-mobile`).

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6
- **Styling**: Tailwind CSS v4 (`Plus Jakarta Sans` typography, earthy `#6F5E4E` palette)
- **Icons**: `lucide-react`
- **Persistence**: Browser `localStorage` pre-seeded with realistic demo properties, rooms, rental applications, invoices, and notifications

## Features

### Pencari Kos (Tenant Flow)
- **Landing & Autentikasi**: Guest browsing (`Cari Kos`), tenant/owner role-separated login and registration, and direct password reset (`Atur Ulang Kata Sandi`).
- **Pencarian & Filter**: Live search by name, address, or room type; filters for budget (`≤ Rp1,5 juta`), room type (`Putri` / `Putra` / `Campur`), facilities, favorites, and nearest distance.
- **Lokasi GPS & Peta Interaktif**: Browser `navigator.geolocation` Haversine distance calculation (with UGM campus fallback), plus an interactive pin map and Google Maps directions links.
- **Detail Kos & Pengajuan Sewa**: Multi-photo gallery, monthly cost breakdown (sewa + listrik + air + laundry), 3-step rental application form with real-time validation, duplicate pending-application guard, and KTP upload (image/PDF file or browser camera capture).
- **Kos Saya & Pembayaran**: Active occupied room view, self-cancellation for `Pending` applications, BCA Virtual Account (copy-to-clipboard) & QRIS payment methods, payment proof image upload, and monthly invoice/activity tracking.

### Pemilik Kos (Owner Portal)
- **Beranda Mitra**: Verified vs. pending revenue cards, room occupancy counters, 4-month verified cashflow chart, KTP preview modal, and `ACC & Tagih` / `Tolak` application actions (auto-generates monthly invoices and assigns rooms).
- **Kamar & Properti**: Full CRUD for kos properties with photo upload, GPS coordinates, and room-unit occupancy management (vacating a room automatically cancels linked approved applications and unpaid bills).
- **Tagihan Penghuni & Akun**: Collection progress bar, manual payment verification (`Konfirmasi Lunas`), new invoice creation (`Buat Tagihan Penghuni`), and owner profile management.

## Demo Accounts

- **Pencari Kos (Tenant)**: `nadia.putri@mail.umn.ac.id` / `password123`
- **Pemilik Kos (Owner)**: `pemilik@kostelle.id` / `password123`

## Development

```bash
npm install
npm run dev
```

Runs on `http://0.0.0.0:3000`.

```bash
npm run lint
npm run build
```
