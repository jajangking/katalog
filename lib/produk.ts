import { gambarContoh } from "@/lib/gambar-contoh";

export type Spesifikasi = {
  label: string;
  nilai: string;
};

export type Produk = {
  id: string;
  kode: string;
  nama: string;
  kategori: string;
  keterangan: string;
  harga: number;
  stok: number;
  /** Jumlah unit dari pesanan berstatus selesai. */
  terjual?: number;
  /** Daftar data URI base64 (data:image/...). Sumber nantinya dari Firestore. */
  foto: string[];
  spesifikasi: Spesifikasi[];
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(nilai: number) {
  return rupiah.format(nilai);
}

// Data contoh untuk pengembangan. Ganti dengan sumber data sebenarnya
// sebelum halaman ini dipakai publik.
export const daftarProduk: Produk[] = [
  {
    id: "lampu-meja-led-lipat",
    kode: "ELK-01",
    nama: "Lampu Meja LED Lipat",
    kategori: "Elektronik",
    keterangan: "Tiga tingkat kecerahan, dapat dilipat, daya 8 W.",
    harga: 189000,
    stok: 24,
    foto: gambarContoh.Elektronik,
    spesifikasi: [
      { label: "Daya", nilai: "8 W" },
      { label: "Tingkat kecerahan", nilai: "3" },
      { label: "Bahan", nilai: "Aluminium dan ABS" },
      { label: "Panjang kabel", nilai: "1,2 m" },
    ],
  },
  {
    id: "kabel-ekstensi-4-colokan",
    kode: "ELK-02",
    nama: "Kabel Ekstensi 4 Colokan",
    kategori: "Elektronik",
    keterangan: "Kabel 3 meter dengan sakelar dan pengaman arus lebih.",
    harga: 135000,
    stok: 8,
    foto: gambarContoh.Elektronik,
    spesifikasi: [
      { label: "Panjang kabel", nilai: "3 m" },
      { label: "Jumlah colokan", nilai: "4" },
      { label: "Sakelar", nilai: "Ada" },
      { label: "Pengaman arus", nilai: "Ada" },
    ],
  },
  {
    id: "speaker-bluetooth-mini",
    kode: "ELK-03",
    nama: "Speaker Bluetooth Mini",
    kategori: "Elektronik",
    keterangan: "Baterai 10 jam, koneksi Bluetooth 5.3, tahan percikan.",
    harga: 299000,
    stok: 9,
    foto: gambarContoh.Elektronik,
    spesifikasi: [
      { label: "Bluetooth", nilai: "5.3" },
      { label: "Daya tahan baterai", nilai: "10 jam" },
      { label: "Ketahanan air", nilai: "IPX4" },
      { label: "Berat", nilai: "320 g" },
    ],
  },
  {
    id: "termometer-dapur-digital",
    kode: "RT-01",
    nama: "Termometer Dapur Digital",
    kategori: "Rumah Tangga",
    keterangan: "Rentang -50 sampai 300 °C, pembacaan dalam 3 detik.",
    harga: 95000,
    stok: 31,
    foto: gambarContoh["Rumah Tangga"],
    spesifikasi: [
      { label: "Rentang suhu", nilai: "-50 sampai 300 °C" },
      { label: "Waktu baca", nilai: "3 detik" },
      { label: "Baterai", nilai: "CR2032" },
      { label: "Panjang probe", nilai: "11 cm" },
    ],
  },
  {
    id: "rak-bumbu-3-tingkat",
    kode: "RT-02",
    nama: "Rak Bumbu 3 Tingkat",
    kategori: "Rumah Tangga",
    keterangan: "Rangka besi lapis serbuk, muat 12 botol bumbu.",
    harga: 129000,
    stok: 0,
    foto: gambarContoh["Rumah Tangga"],
    spesifikasi: [
      { label: "Bahan", nilai: "Besi lapis serbuk" },
      { label: "Jumlah tingkat", nilai: "3" },
      { label: "Kapasitas", nilai: "12 botol" },
      { label: "Dimensi", nilai: "40 × 15 × 45 cm" },
    ],
  },
  {
    id: "timbangan-dapur-5-kg",
    kode: "RT-03",
    nama: "Timbangan Dapur 5 kg",
    kategori: "Rumah Tangga",
    keterangan: "Ketelitian 1 gram, permukaan kaca, satuan gram dan ons.",
    harga: 145000,
    stok: 14,
    foto: gambarContoh["Rumah Tangga"],
    spesifikasi: [
      { label: "Kapasitas", nilai: "5 kg" },
      { label: "Ketelitian", nilai: "1 g" },
      { label: "Permukaan", nilai: "Kaca" },
      { label: "Baterai", nilai: "AAA 2 buah" },
    ],
  },
  {
    id: "matras-yoga-6-mm",
    kode: "OR-01",
    nama: "Matras Yoga 6 mm",
    kategori: "Olahraga",
    keterangan: "Busa TPE anti-selip, panjang 183 cm, termasuk tali gulung.",
    harga: 210000,
    stok: 12,
    foto: gambarContoh.Olahraga,
    spesifikasi: [
      { label: "Ketebalan", nilai: "6 mm" },
      { label: "Panjang", nilai: "183 cm" },
      { label: "Lebar", nilai: "61 cm" },
      { label: "Bahan", nilai: "Busa TPE" },
    ],
  },
  {
    id: "botol-minum-750-ml",
    kode: "OR-02",
    nama: "Botol Minum 750 ml",
    kategori: "Olahraga",
    keterangan: "Stainless steel, penutup ulir, tahan panas 6 jam.",
    harga: 78000,
    stok: 40,
    foto: gambarContoh.Olahraga,
    spesifikasi: [
      { label: "Kapasitas", nilai: "750 ml" },
      { label: "Bahan", nilai: "Stainless steel 304" },
      { label: "Tahan panas", nilai: "6 jam" },
      { label: "Berat", nilai: "380 g" },
    ],
  },
  {
    id: "dumbbell-5-kg-sepasang",
    kode: "OR-03",
    nama: "Dumbbell 5 kg (Sepasang)",
    kategori: "Olahraga",
    keterangan: "Lapisan karet, pegangan berulir, berat total 10 kg.",
    harga: 420000,
    stok: 5,
    foto: gambarContoh.Olahraga,
    spesifikasi: [
      { label: "Berat per unit", nilai: "5 kg" },
      { label: "Berat total", nilai: "10 kg" },
      { label: "Lapisan", nilai: "Karet" },
      { label: "Diameter pegangan", nilai: "3,2 cm" },
    ],
  },
  {
    id: "obeng-set-12-mata",
    kode: "PK-01",
    nama: "Obeng Set 12 Mata",
    kategori: "Perkakas",
    keterangan: "Mata Phillips, flat, dan Torx, gagang anti-selip.",
    harga: 165000,
    stok: 17,
    foto: gambarContoh.Perkakas,
    spesifikasi: [
      { label: "Jumlah mata", nilai: "12" },
      { label: "Tipe mata", nilai: "Phillips, flat, Torx" },
      { label: "Gagang", nilai: "Anti-selip" },
      { label: "Panjang", nilai: "20 cm" },
    ],
  },
  {
    id: "meteran-laser-40-m",
    kode: "PK-02",
    nama: "Meteran Laser 40 m",
    kategori: "Perkakas",
    keterangan: "Akurasi 2 mm, mode luas dan volume, baterai terisi ulang.",
    harga: 385000,
    stok: 3,
    foto: gambarContoh.Perkakas,
    spesifikasi: [
      { label: "Jangkauan", nilai: "40 m" },
      { label: "Akurasi", nilai: "±2 mm" },
      { label: "Mode", nilai: "Jarak, luas, volume" },
      { label: "Baterai", nilai: "Isi ulang" },
    ],
  },
  {
    id: "tang-kombinasi-8-inci",
    kode: "PK-03",
    nama: "Tang Kombinasi 8 Inci",
    kategori: "Perkakas",
    keterangan: "Baja karbon, gagang berlapis karet, bukaan rahang 30 mm.",
    harga: 85000,
    stok: 22,
    foto: gambarContoh.Perkakas,
    spesifikasi: [
      { label: "Panjang", nilai: "8 inci" },
      { label: "Bahan", nilai: "Baja karbon" },
      { label: "Bukaan rahang", nilai: "30 mm" },
      { label: "Gagang", nilai: "Karet" },
    ],
  },
];
