<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Aturan Anti-Slop

Aturan ini mengikat semua agen AI dan kontributor manusia di repo ini. Tujuannya satu:
tidak ada output generik, tidak ada hiasan tanpa fungsi, tidak ada klaim tanpa bukti.

Kalau ragu antara "terlihat keren" dan "jelas serta berguna", pilih yang kedua.

---

## 1. Desain & UI

**Dilarang (ciri khas slop):**

- Hero generik: judul besar + subjudul normatif + 2 tombol + ilustrasi abstrak.
- Gradien ungu–biru, glow neon, blob blur, partikel, atau "aurora" sebagai default.
- Glassmorphism, bayangan tebal, dan sudut membulat besar dipakai serentak di semua kartu.
- Emoji sebagai ikon UI (🚀 ✨ 🔥). Pakai ikon SVG/icon set yang konsisten.
- Tiga kartu fitur berisi teks pemasaran kosong ("Cepat", "Aman", "Mudah").
- Testimoni, logo klien, angka statistik, atau badge penghargaan yang dikarang.
- Animasi masuk untuk setiap elemen, parallax di mana-mana, hover effect yang tidak memberi informasi.
- Teks placeholder yang dibiarkan: "Lorem ipsum", "Your text here", "Coming soon" tanpa tiket.
- Dark mode "premium" otomatis tanpa diminta.
- Layout yang hanya terlihat benar di satu lebar layar.

**Diwajibkan:**

- Setiap elemen visual harus menjawab: apa fungsinya? Kalau tidak ada jawaban, hapus.
- Hierarki jelas: satu tujuan utama per halaman, satu aksi utama per bagian.
- Kontras teks memenuhi WCAG AA; ukuran sentuh minimal 44×44 px.
- Fokus keyboard terlihat, urutan tab logis, `alt` bermakna (bukan "gambar").
- State nyata, bukan hanya happy path: loading, kosong, error, terlalu panjang, gagal jaringan.
- Data nyata atau data contoh yang **jelas ditandai** sebagai contoh.
- Responsif di 320 px, 768 px, dan desktop — diperiksa, bukan diasumsikan.
- Palet dan tipografi dipilih sekali di token (`globals.css` / Tailwind theme), tidak acak per komponen.

---

## 2. Kode

**Dilarang:**

- Abstraksi yang belum dibutuhkan: helper, wrapper, `utils/`, `services/` untuk satu pemakaian.
- Komponen "serba bisa" dengan 12 prop opsional.
- Komentar yang mengulang kode (`// increment counter`) atau menjelaskan hal yang sudah jelas.
- `any`, `as unknown as`, dan `@ts-ignore` untuk menyembunyikan error.
- Dependency baru untuk hal yang bisa ditulis 10 baris (lodash, axios bila `fetch` cukup, library tanggal untuk satu format).
- Kode mati, file kosong, ekspor yang tidak dipakai, `console.log` sisa debug.
- Duplikasi: dua fungsi yang melakukan hal sama dengan nama berbeda.
- Refactor file yang tidak terkait dengan tugas.
- Placeholder `TODO` tanpa penjelasan alasan dan syarat selesai.

**Diwajibkan:**

- Baca kode sekitar dulu; ikuti pola, penamaan, dan struktur yang sudah ada.
- Diff sekecil mungkin untuk mencapai tujuan. Satu perubahan = satu alasan.
- Server Component secara default di Next.js; `"use client"` hanya bila butuh interaktivitas.
- Batas data eksplisit: validasi input, tangani `null`/`undefined`, jangan percaya API.
- Nama menjelaskan maksud (`produkHabis`, bukan `flag2`).
- Kalau butuh keputusan produk/data yang tidak diketahui: **tanya**, jangan mengarang.
- Jalankan `npm run lint` dan `npm run build` sebelum menyatakan selesai.

---

## 3. Teks & Copy

**Dilarang:**

- Frasa pemasaran kosong: "solusi inovatif", "tingkatkan pengalaman", "seamless", "unlock", "elevate", "revolusioner", "terdepan".
- Kalimat yang bisa dipakai produk apa pun tanpa diubah.
- Superlatif tanpa bukti: "tercepat", "terbaik", "#1".
- Tanda pisah em dash berlebihan dan daftar bertingkat yang tidak perlu.
- Menyebut fitur yang belum ada.
- Nada ceria palsu dan tanda seru berlebihan.

**Diwajibkan:**

- Bahasa konkret: sebut benda, angka, dan aksi. "Filter kategori dan harga" > "temukan produk impianmu".
- Bahasa Indonesia yang wajar; istilah teknis dipakai bila memang istilahnya.
- Setiap label tombol menjelaskan hasilnya ("Simpan perubahan", bukan "Submit").
- Pesan error memberi tahu apa yang salah dan cara memperbaikinya.

---

## 4. Proses Kerja Agen

1. **Periksa dulu**: struktur repo, dependency, konvensi. Jangan menebak isi file.
2. **Nyatakan rencana** sebelum perubahan besar (lebih dari ~3 file atau skema data).
3. **Jangan menghapus/menimpa** pekerjaan yang tidak dipahami. Investigasi dulu.
4. **Jangan menambah** library, halaman, atau fitur yang tidak diminta.
5. **Jangan mengklaim** sesuatu berfungsi tanpa menjalankannya.
6. **Laporkan jujur**: apa yang berubah, apa yang belum, apa yang diasumsikan.
7. Kalau instruksi ambigu, ajukan pertanyaan spesifik — bukan menebak lalu menulis banyak kode.

---

## 5. Definisi Selesai

Sebuah perubahan dianggap selesai hanya jika:

- [ ] Tujuan yang diminta tercapai, tidak lebih.
- [ ] Tidak ada placeholder, teks contoh tak bertanda, atau data karangan.
- [ ] State kosong/loading/error ditangani.
- [ ] Lint dan build lolos.
- [ ] Tidak ada dependency atau file baru yang tidak dijelaskan.
- [ ] Tampilan diperiksa di lebar layar kecil dan besar.
