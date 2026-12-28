# Challenge Personal Collection — Modul 6

## Jalankan di Laragon (tanpa npm build)
Project memakai Laravel 12 + modul JavaScript/CSS native pada public/flipplay. Tidak membutuhkan Node/Vite saat menjalankan website.
1. Ekstrak ZIP, buka terminal Laragon dari folder yang memuat artisan.
2. Pastikan PHP sesuai composer.json. Jika memakai lock lama yang membutuhkan PHP 8.4, gunakan PHP yang kompatibel, atau pada PHP 8.2 jalankan composer update (mengubah lock); jangan --ignore-platform-reqs.
3. composer install (jika vendor belum ada). Bila memakai project yang sudah berjalan, tetap gunakan .env dan database lama, jangan regenerate APP_KEY.
4. Untuk instalasi baru: copy .env.example .env; php artisan key:generate.
5. .env.example memakai SQLite: buat database/database.sqlite jika belum ada (Windows CMD: if not exist database\database.sqlite type nul > database\database.sqlite). Atau konfigurasi MySQL yang sudah tersedia.
6. php artisan migrate --seed
7. php artisan db:seed --class=DemoMediaSeeder (opsional, membuat enam media demo unik tanpa menimpa data yang ada).
8. php artisan storage:link
9. php artisan serve
10. http://127.0.0.1:8000
Akun user: test@example.com / password; creator: creator@example.com / password.
Aset native dilayani langsung Laravel; tidak perlu npm install, npm run build, atau Live Server.

## Endpoint
| Method | Endpoint | Perilaku |
|---|---|---|
| GET | /api/users/{user}/media | Seluruh koleksi milik user, setiap item memiliki status |
| GET | /api/users/{user}/media?status=PLANNED | Filter backend |
| POST | /api/users/{user}/media/{media} | Simpan tanpa body status; backend menetapkan PLANNED |
| PATCH | /api/users/{user}/media/{media}/status | Body JSON {"status":"IN_PROGRESS"} |
| DELETE | /api/users/{user}/media/{media} | Hapus koleksi, bukan media |

Bearer JWT wajib. Pilihan status tepat: PLANNED, IN_PROGRESS, COMPLETED. Param status tidak dikirim untuk Semua. Status invalid/missing saat PATCH atau filter invalid: 422. Token tanpa izin pemilik: 403. Media belum ada dalam koleksi: 404. Duplikat attach: 409. API publik media tidak memuat status karena status bersifat per-user. Database memberi default PLANNED pada relasi lama dan baru; status yang dikirim saat attach diabaikan.

## Cara demo
1. Login user, simpan dua media dari katalog. Buka Koleksi saya: keduanya Direncanakan (PLANNED).
2. Ubah satu media menjadi Sedang berlangsung (IN_PROGRESS), lalu Selesai (COMPLETED). Refresh browser untuk memperlihatkan status persisten.
3. Klik tab Direncanakan/Sedang berlangsung/Selesai/Semua. F12 Network: GET /api/users/{id}/media?status=...; Semua tidak membawa query.
4. Import postman/FlipPlay_Collection_Challenge.postman_collection.json. Jalankan folder 01, 02, 03, lalu 04. Token, ID user/media otomatis. Collection membuat dua akun baru + dua media uji agar tidak mengganggu data lama. Folder terakhir membersihkan dua konten demo (akun registrasi tetap tersimpan).
5. Bukti keamanan: 422 status INVALID; 403 memakai token akun lain; 404 update media yang tidak disimpan; 401 tanpa token.
6. Jalankan php artisan test --filter=CollectionStatusTest untuk pengujian otomatis, jika dependensi PHP sudah tersedia.

## Lokasi kode
- database/migrations/2026_12_28_000001_add_status_to_media_user.php — kolom status dan default.
- app/Enums/CollectionStatus.php — pilihan enum.
- app/Models/User.php — relasi withPivot('status').
- app/Http/Controllers/Api/MediaController.php — userMedia(), attachMedia(), updateCollectionStatus(), authorizeCollectionOwner().
- app/Http/Resources/MediaResource.php — status hanya jika pivot tersedia.
- routes/api.php — endpoint PATCH.
- public/flipplay/app.js — render koleksi, pengubah status, filter.
- public/flipplay/services/mediaService.js — API query status dan PATCH.
- public/flipplay/services/apiClient.js — request Fetch terpusat, JWT, error handling.
- public/flipplay/app.css — desain baru responsif.
- tests/Feature/CollectionStatusTest.php — test default, validasi, akses, filter, persistensi.
