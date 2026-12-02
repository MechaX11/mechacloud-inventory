# MechaCloud Inventory — PT Mecha Digital Nusantara

Portal Admin Manajemen Produk & Stok Toko Top-Up Game Berbasis Cloud Computing (**Tugas Akhir Cloud Computing — Rifaldo Firmansyah / 241011700662 / Sistem Informasi**).

## Fitur Utama
- **Autentikasi & RBAC:** Login berbasis Supabase Auth dengan pemisahan peran **Owner** (akses penuh termasuk hapus produk) vs **Staff Shift** (operasional harian, hapus dikunci di UI & PostgreSQL RLS).
- **Dashboard Analitik:** 4 KPI cards, grafik distribusi stok per game, peringatan *Low Stock* dengan restock cepat, dan aktivitas mutasi terakhir.
- **CRUD Produk + Cloud Object Storage:** Tambah, cari, filter, ubah harga/margin otomatis, hapus produk, dan upload gambar thumbnail langsung ke bucket `product-images`.
- **Mutasi Stok & Audit Trail:** Restock (`IN`) & Pengurangan (`OUT`) tercatat permanen di tabel `stock_logs`.
- **Laporan Inventori:** Rekap valuasi modal, estimasi nilai jual & margin per game, plus Export CSV & Cetak PDF.

## Panduan Deploy Gratis ke Cloud (5 Menit — Tanpa Kartu Kredit)

### 1. Setup Database & Storage di Supabase (Gratis)
1. Buka [supabase.com](https://supabase.com) → login dengan GitHub → klik **New Project** (beri nama `mechacloud-inventory`, pilih Region **Singapore**).
2. Buka menu **SQL Editor** → klik **New Query** → salin seluruh isi file `supabase/schema.sql` lalu klik **Run**.
   - Script ini otomatis membuat tabel `profiles`, `products`, `stock_logs`, kebijakan keamanan **Row Level Security (RLS)**, bucket storage `product-images`, dan data awal 11 produk top-up game.
3. Agar registrasi akun demo langsung aktif tanpa konfirmasi email: buka **Authentication → Providers → Email** → matikan **Confirm email** → klik **Save**.
4. Buka **Project Settings → API** → salin:
   - `Project URL` → untuk `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → untuk `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 2. Deploy Live di Vercel (Gratis + CI/CD Otomatis)
1. Push folder project ini ke repository GitHub kamu.
2. Buka [vercel.com](https://vercel.com) → login dengan GitHub → klik **Add New → Project** → pilih repo `mechacloud-inventory`.
3. Di bagian **Environment Variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL` = *(Project URL dari Supabase)*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = *(anon public key dari Supabase)*
4. Klik **Deploy** → tunggu ±1 menit → website kamu langsung **LIVE** di `https://mechacloud-inventory.vercel.app`!

### 3. Buat 2 Akun Demo (Owner & Staff)
Buka URL live kamu → klik tab **Daftar Akun Demo**:
- **Akun Owner:** pilih role `Owner / Super Admin` (contoh: `owner@mechadigital.co.id`)
- **Akun Staff:** pilih role `Staff Admin` (contoh: `staff@mechadigital.co.id`)

### Menjalankan Secara Lokal
```bash
npm install
cp .env.example .env.local   # opsional; tanpa .env.local otomatis jalan di Mode Demo Lokal
npm run dev
```
