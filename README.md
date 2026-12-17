# Frontend — Catat Keuangan

SPA pencatatan keuangan. React + Vite + TypeScript + Tailwind CSS v4 + React Router.
Spesifikasi di [docs/PRD.md](./docs/PRD.md), token dan komponen di [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md).

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173 (proxy /api -> http://localhost:4000)
```

Jalankan juga backend (repo `backend-catat-keuangan`) di port 4000. Untuk API di domain lain, isi `VITE_API_URL` (lihat `.env.example`).

| Skrip | Fungsi |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Cek tipe + build produksi |
| `npm run typecheck` | Cek tipe |
| `npm test` | Tes (Vitest) |

## Struktur

```
src/
├─ app/                 router
├─ components/ui/       Button, Card, StatCard, Field, MoneyInput, Modal, ProgressBar, ...
├─ components/layout/   AppShell (sidebar desktop, bottom nav + FAB mobile)
├─ features/            auth, transactions (form quick add)
├─ lib/                 api client (auto refresh token), format (Rupiah/tanggal), queries
└─ pages/               Dashboard, Transaksi, Dompet, Kategori, Anggaran, ...
```

Token desain (warna, bayangan, font) ada di `src/index.css` blok `@theme`.

## Status

Sudah: login/daftar, sesi via refresh cookie, dashboard (ringkasan, donat, tren, anggaran, transaksi terbaru), daftar transaksi + cari/filter tipe, quick add transaksi, dompet.

Menyusul: form anggaran, kelola kategori, halaman laporan, impor/ekspor, pengaturan profil, mode gelap, lupa password.
