# UMKM SMART AI — Panduan pemasangan

Aplikasi web responsif untuk pengelolaan UMKM. Fitur awal:
- Registrasi dan login pengguna melalui Supabase Auth
- Profil usaha
- Pencatatan pemasukan dan pengeluaran
- Pengelolaan persediaan dan peringatan stok minimum
- Dashboard dan ringkasan laporan
- AI Assistant yang menerima konteks data usaha milik pengguna
- Marketing Assistant (menggunakan endpoint AI yang sama)

## Penting
Source code ini adalah fondasi aplikasi yang perlu dikonfigurasi dan dipublikasikan. Aplikasi belum online dan belum terhubung ke akun Supabase/OpenAI milik Anda sampai langkah konfigurasi berikut selesai. Jangan kirim API key atau password ke chat.

## A. Siapkan Supabase (database + login)
1. Buka https://supabase.com/ lalu buat akun dan proyek baru.
2. Simpan Project URL dan anon/public key dari Project Settings → API.
3. Buka SQL Editor di dashboard Supabase.
4. Salin seluruh isi `supabase/schema.sql`, lalu jalankan.
5. Buka Authentication → Providers → Email. Pastikan Email aktif.
6. Untuk uji coba lokal, Anda dapat menonaktifkan Confirm email sementara di Authentication → Settings. Untuk penggunaan publik, aktifkan kembali verifikasi email.

## B. Siapkan OpenAI API
1. Buka https://platform.openai.com/api-keys
2. Buat API key dan simpan secara privat.
3. API key hanya dipasang di server melalui `OPENAI_API_KEY`, jangan pernah menaruhnya pada variabel `NEXT_PUBLIC_` atau kode browser.
4. Penggunaan API dapat dikenakan biaya sesuai pemakaian dan saldo/billing akun API. Langganan ChatGPT tidak otomatis mencakup biaya API.

## C. Jalankan di komputer
Perlu Node.js 20 atau lebih baru.
1. Ekstrak ZIP ini.
2. Salin `.env.example` menjadi `.env.local`.
3. Isi:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` (opsional, default `gpt-4.1-mini`)
4. Buka terminal pada folder proyek, jalankan `npm install`.
5. Jalankan `npm run dev`.
6. Buka `http://localhost:3000`.

## D. Publikasikan agar bisa dibuka lewat HP dan laptop
1. Unggah folder proyek ke repository GitHub privat.
2. Buat akun di https://vercel.com/ dan impor repository tersebut.
3. Tambahkan semua variabel dari `.env.local` di Vercel → Project Settings → Environment Variables. Jangan unggah `.env.local` ke GitHub.
4. Deploy.
5. Tambahkan domain sendiri bila sudah tersedia.
6. Di Supabase Authentication → URL Configuration, masukkan URL website Vercel sebagai Site URL dan tambahkan URL tersebut ke Redirect URLs.

## E. Pengujian awal
1. Daftar akun.
2. Login.
3. Isi profil usaha.
4. Tambahkan pemasukan dan pengeluaran.
5. Tambahkan stok dengan batas minimum.
6. Buka AI Assistant dan tanyakan analisis kondisi usaha.
7. Daftar akun kedua untuk memastikan data akun pertama tidak terlihat oleh akun kedua.

## Catatan keamanan dan akurasi
- Row Level Security (RLS) diaktifkan agar setiap pengguna hanya mengakses baris miliknya.
- Jangan pernah memasukkan Supabase service-role key ke frontend.
- Data AI adalah alat bantu analisis; periksa hasil sebelum mengambil keputusan.
- Laporan saat ini adalah ringkasan transaksi tercatat, belum laporan akuntansi lengkap.
- Sebelum dipakai secara komersial, tambahkan validasi lebih lanjut, pembatasan penggunaan AI, backup, logging, kebijakan privasi, dan pengujian keamanan.
