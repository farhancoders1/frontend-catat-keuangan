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
| `npm test` | Tes unit (Vitest) |
| `npm run e2e` | Tes end-to-end (Playwright), lihat bawah |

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

## Tes end-to-end (Playwright)

Menjalankan aplikasi sungguhan (frontend + backend + PostgreSQL) di browser Edge/Chrome yang sudah terpasang.

```bash
# butuh: repo backend di ../backend (atau E2E_BACKEND_DIR) dan satu database PostgreSQL KHUSUS tes
E2E_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/catat_e2e" npm run e2e
```

- Nama database wajib mengandung `e2e` atau `test`. **Semua datanya dikosongkan** setiap run.
- Port yang dipakai: API 4010, web 5180. Ganti browser dengan `E2E_BROWSER=chrome`.
- Cakupan: autentikasi (termasuk reset password), dompet, kategori, transaksi (tambah/ubah/hapus/urungkan/filter), dashboard, anggaran, laporan, impor/ekspor, pengaturan, dan tampilan mobile.

## Status

Semua fitur MVP di [docs/PRD.md](./docs/PRD.md) (F1–F7) sudah tersedia. Belum: mode gelap, transaksi berulang, PWA, laporan PDF (fitur "Should/Could Have").
