# Kostelle — Boarding House Rental & Property Management Platform

Kostelle is a full-stack web platform for boarding house (*kos*) rentals and monthly occupancy management around Yogyakarta (Sleman / UGM area), connecting tenants and boarding house owners in a unified workflow.

## Architecture

The repository is cleanly separated into frontend (`client/`) and backend (`server/`):

- **`client/`** — React 19, TypeScript, Vite 6, Tailwind CSS v4 (`Outfit`, `DM Sans`, and `JetBrains Mono` typography; `#4B3F35` espresso brown & `#10B981` emerald palette)
- **`server/`** — Express 5 API server (`server/routes/api.ts`), JSON persistence store (`server/store/jsonStore.ts`, `server/data/*.json` with embedded cold-start fallback seeds), Vite dev/prod server (`server/server.ts`), and Vercel Build Output API bundler (`server/vercel.ts`, `server/build.mjs`)

## Features

### Tenant Flow (*Pencari Kos*)
- **Landing & Guest Discovery**: Clean editorial storefront with instant search, quick category filters (*Putri*, *Putra*, *Campur*, budget ≤ Rp1,5M), and guest browsing before registration.
- **Catalog, Filtering & Interactive Map**: Persistent filter sidebar (room type, budget, facilities, favorites, nearest distance), Bundaran UGM reference distance calculation, and interactive pin map with Google Maps directions links.
- **Property Detail & Rental Application**: Multi-photo gallery, transparent monthly cost breakdown (base rent, electricity, water, laundry), 3-step online rental application with duplicate-pending guard, and KTP upload (image or PDF).
- **Occupancy Status & Monthly Billing**: Active room tracking, self-cancellation for pending applications, BCA Virtual Account (one-click copy) and QRIS payment methods, payment proof upload, and activity feed.
- **Mobile App Link**: Dismissible **Get the App** button linking directly to the Android release (`Kostelle-mobile` v1.0.2).

### Owner Portal (*Pemilik Kos*)
- **Operations Dashboard**: Verified vs. pending revenue cards, room occupancy metrics, 4-month verified cashflow chart, KTP document preview modal, and one-click approval/rejection (`Setujui & Tagih` / `Tolak`) with automatic monthly invoice generation.
- **Rooms & Properties**: Full CRUD for boarding house properties with photo upload, GPS coordinates, and unit-level occupancy management (vacating an occupied unit automatically cancels linked approved applications and unpaid bills).
- **Billing & Cash Collection**: Collection progress tracking, manual payment verification (`Konfirmasi Lunas`), payment proof viewer, and custom tenant invoice creation.

## Demo Accounts

- **Tenant (*Pencari Kos*)**: `nadia.putri@mail.umn.ac.id` / `password123`
- **Owner (*Pemilik Kos*)**: `pemilik@kostelle.id` / `password123`

## Local Development

```bash
npm install
npm run dev
```

