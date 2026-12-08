# Katalog ELECTRICITY - ART

Katalog barang dengan pencarian dan filter, keranjang, checkout QRIS/COD/tanya dulu, dan panel admin untuk stok serta pesanan.

## Menjalankan lokal

1. `npm install`
2. Salin `.env.example` menjadi `.env.local`.
3. Simpan service account Firebase di `secrets/firebase-service-account.json` dan isi `FIREBASE_SERVICE_ACCOUNT_PATH`.
4. Isi `ADMIN_PASSWORD` dengan password kuat. Password contoh `ganti-password-ini` ditolak.
5. Jalankan `npm run dev`, buka `http://localhost:3000`. Panel admin ada di `/admin/masuk`.

Data disimpan di Firestore:

- `katalog_produk`
- `katalog_pesanan`
- `katalog_statistik` (pengunjung dan jumlah yang aktif)

## Deploy ke Vercel

1. Rotasi service account key yang pernah terekspos, lalu unduh JSON baru.
2. Di Vercel, buka Project Settings -> Environment Variables. Tambahkan:
   - `FIREBASE_SERVICE_ACCOUNT_JSON`: isi base64 dari file JSON.
     ```bash
     base64 secrets/firebase-service-account.json | tr -d '\n'
     ```
   - `ADMIN_PASSWORD`: password admin untuk produksi.
3. Jangan isi `FIREBASE_SERVICE_ACCOUNT_PATH` di Vercel. File `secrets/` tidak ikut ter-deploy.
4. Deploy. Matikan Deployment Protection untuk domain publik agar katalog dan halaman QRIS bisa dibuka pembeli.
5. Buka `/admin/masuk` dan login.

## Catatan

- Riwayat pesanan hanya memakai nomor HP tanpa verifikasi.
- Foto barang disimpan sebagai base64 di Firestore. Jaga ukuran foto karena katalog mengirimkannya ke browser.
- Jumlah terjual dihitung dari pesanan berstatus `selesai`, bukan dari pesanan yang masih diproses.
- Statistik pengunjung tampil di halaman katalog dan panel admin, memakai cookie acak tanpa data pribadi. Angka aktif berarti ada denyut dalam 2 menit terakhir.
- Firestore memakai database default yang juga dipakai aplikasi lain. Jangan mengubah rules global tanpa koordinasi.
- Jangan commit `secrets/` atau `.env.local`.
