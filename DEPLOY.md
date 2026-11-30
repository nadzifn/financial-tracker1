# Panduan Deploy ke Vercel + Supabase

Panduan ini disiapkan agar aplikasi **Nadzif Finance Tracker** dapat di-deploy ke **Vercel** dengan database **Supabase** tanpa mengubah fungsi, tampilan, maupun data yang sudah ada di browser (`localStorage`).

## 1. Siapkan Database di Supabase
1. Login ke [Supabase Dashboard](https://supabase.com/dashboard) dan buat/buka project Anda.
2. Buka menu **SQL Editor** > **New Query**.
3. Salin seluruh isi file `supabase-schema.sql`, tempel ke editor, lalu klik **Run**.
4. Pastikan 3 tabel berhasil dibuat: `transactions`, `savings_goals`, dan `initial_balances`.
5. Buka menu **Project Settings** > **API** lalu catat:
   - **Project URL** (`SUPABASE_URL`)
   - **service_role secret** (`SUPABASE_SERVICE_ROLE_KEY`)

## 2. Deploy ke Vercel
1. Push repository ini ke GitHub/GitLab/Bitbucket (atau deploy langsung via Vercel CLI).
2. Buka [Vercel Dashboard](https://vercel.com/new) dan import repository `financial-tracker`.
3. Pada bagian **Environment Variables**, tambahkan:
   - `SUPABASE_URL` = Project URL dari Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` = service_role key dari Supabase
4. Biarkan **Framework Preset** sebagai `Other` (tidak perlu build command khusus).
5. Klik **Deploy**.

## 3. Migrasi Data yang Sudah Ada
- Saat pertama kali membuka web yang sudah di-deploy di Vercel, aplikasi tetap membaca data dari `localStorage` seperti biasa.
- Jika database Supabase masih kosong, aplikasi akan **otomatis mengunggah data yang sudah ada** ke Supabase tanpa menghapus data lokal.
- Setiap kali Anda menambah, mengedit, menghapus, import, atau reset data, perubahan akan tersimpan di `localStorage` sekaligus disinkronkan ke Supabase melalui `/api/finance`.
