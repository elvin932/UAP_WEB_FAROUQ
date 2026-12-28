# FlipPlay — Aesthetic Edition

Aplikasi Personal Library untuk challenge UAP Pemrograman Web. Backend Laravel REST API dengan autentikasi JWT, role user/creator, upload thumbnail, dan Personal Collection. Frontend aktif adalah modul JavaScript native dan CSS di `public/flipplay/`, sehingga **tidak membutuhkan npm install, npm run build, atau Vite**.

## Jalankan di Laragon

**Jika project versi sebelumnya sudah berjalan**, cukup salin folder `public/flipplay/` dari edisi ini ke project lama (ganti file dengan nama yang sama), lalu refresh browser dengan Ctrl+F5. Database, akun, dan konfigurasi tetap sama.

**Untuk instalasi baru:**

1. Ekstrak ZIP dan buka terminal Laragon pada folder `FlipPlay_Aesthetic` (yang memuat `artisan`).
2. Pastikan versi PHP memenuhi dependensi Composer. Jika Composer lock memerlukan versi lebih tinggi, gunakan PHP yang sesuai; untuk PHP 8.2, `composer update` dapat menyelesaikan ulang dependensi jika batasan versi mengizinkan. Jangan gunakan `--ignore-platform-reqs`.
3. Jalankan di terminal CMD Laragon:

   ```cmd
   composer install
   copy .env.example .env
   php artisan key:generate
   if not exist database\database.sqlite type nul > database\database.sqlite
   php artisan migrate --seed
   php artisan db:seed --class=DemoMediaSeeder
   php artisan storage:link
   php artisan serve
   ```

   Perintah SQLite di atas berlaku jika menggunakan konfigurasi SQLite bawaan. Jika database MySQL, sesuaikan DB_* di `.env` terlebih dahulu. Jangan timpa `.env` atau membuat ulang APP_KEY pada instalasi yang sudah berjalan.

4. Buka http://127.0.0.1:8000.

## Akun demo lokal
- User: `test@example.com` / `password`
- Creator: `creator@example.com` / `password`

Akun ini hanya untuk demo lokal. Login sebagai creator untuk membuka Creator Studio dan mengelola konten.

## Demo challenge

1. Login sebagai user, simpan media dari katalog. Buka Koleksi saya dan lihat status awal PLANNED (Direncanakan).
2. Ubah status ke IN_PROGRESS (Sedang berlangsung) kemudian COMPLETED (Selesai).
3. Gunakan filter status dan opsi Semua. Filter melakukan GET ke API backend, bukan filter client-side.
4. Hapus koleksi. Media tetap ada di katalog.
5. Uji input status di luar enum (422), token kosong (401), dan perubahan koleksi milik akun lain (403) melalui Postman.

## Postman dan kode

Import `postman/FlipPlay_Collection_Challenge.postman_collection.json` dan jalankan folder secara berurutan. Base URL lokal: `http://127.0.0.1:8000/api`.

- [Panduan challenge & letak kode](docs/challenge-personal-collection.md)
- [Dokumentasi endpoint API](docs/api-documentation.md)
- [Panduan Creator Studio](docs/creator-studio-postman.md)
- `public/flipplay/app.css` — visual Aesthetic Edition, desain responsif.
- `public/flipplay/app.js` — UI, integrasi API, status & filter.
- `public/flipplay/art/` — tujuh ilustrasi asli yang disimpan lokal; enam gambar katalog demo dan satu banner. Gambar upload dari API tetap diprioritaskan.
- `resources/views/welcome.blade.php` — entry point frontend.
- `app/Http/Controllers/Api/MediaController.php` — operasi media/koleksi.
- `database/migrations/2026_12_28_000001_add_status_to_media_user.php` — status default backend.
- `tests/Feature/CollectionStatusTest.php` — pengujian challenge.

Frontend lama berbasis Vite (di `resources/js`) tetap disertakan sebagai kode referensi, tetapi tidak digunakan oleh halaman revisi. Untuk menguji backend setelah dependensi terpasang: `php artisan test`.

## Catatan desain
Warna navy, dusty peach, dan lavender; ilustrasi sinematik lokal; status koleksi punya warna berbeda dan label teks. Tidak ada endpoint, migration, aturan bisnis, atau collection Postman yang diubah dalam revisi visual ini.
