import type { Produk, Spesifikasi } from "@/lib/produk";

/** Batas aman di bawah 1 MiB per dokumen Firestore. */
export const BATAS_TOTAL_FOTO = 900_000;

const POLA_KODE = /^[A-Z0-9][A-Z0-9-]{1,15}$/;
const POLA_FOTO = /^data:image\/(?:jpeg|png|webp|svg\+xml);base64,/;

export type NilaiProduk = Omit<Produk, "id">;

type HasilValidasi =
  | { ok: true; nilai: NilaiProduk }
  | { ok: false; pesan: string };

function teks(nilai: unknown) {
  return typeof nilai === "string" ? nilai.trim() : "";
}

export function validasiProduk(input: unknown): HasilValidasi {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, pesan: "Data barang tidak valid." };
  }

  const data = input as Record<string, unknown>;

  const nama = teks(data.nama);
  if (nama.length < 2 || nama.length > 80) {
    return { ok: false, pesan: "Nama barang harus 2–80 karakter." };
  }

  const kode = teks(data.kode).toUpperCase();
  if (!POLA_KODE.test(kode)) {
    return {
      ok: false,
      pesan:
        "Kode barang 2–16 karakter: huruf, angka, atau tanda hubung. Contoh: ELK-04.",
    };
  }

  const kategori = teks(data.kategori);
  if (kategori.length < 2 || kategori.length > 40) {
    return { ok: false, pesan: "Kategori harus 2–40 karakter." };
  }

  const keterangan = teks(data.keterangan);
  if (keterangan.length < 10 || keterangan.length > 600) {
    return { ok: false, pesan: "Keterangan harus 10–600 karakter." };
  }

  const harga = Number(data.harga);
  if (!Number.isSafeInteger(harga) || harga < 0 || harga > 1_000_000_000) {
    return { ok: false, pesan: "Harga harus bilangan bulat 0 atau lebih." };
  }

  const stok = Number(data.stok);
  if (!Number.isSafeInteger(stok) || stok < 0 || stok > 1_000_000) {
    return { ok: false, pesan: "Stok harus bilangan bulat 0 atau lebih." };
  }

  const fotoMentah = Array.isArray(data.foto) ? data.foto : [];
  if (fotoMentah.length < 1 || fotoMentah.length > 3) {
    return { ok: false, pesan: "Isi 1–3 foto barang." };
  }

  const foto: string[] = [];
  for (const item of fotoMentah) {
    if (typeof item !== "string" || !POLA_FOTO.test(item)) {
      return {
        ok: false,
        pesan: "Foto harus berupa data gambar base64 (JPG, PNG, WebP, atau SVG).",
      };
    }
    foto.push(item);
  }

  const totalFoto = foto.reduce((jumlah, item) => jumlah + item.length, 0);
  if (totalFoto > BATAS_TOTAL_FOTO) {
    return {
      ok: false,
      pesan:
        "Total ukuran foto terlalu besar. Pakai foto yang lebih kecil atau kurangi jumlahnya.",
    };
  }

  const spekMentah = Array.isArray(data.spesifikasi) ? data.spesifikasi : [];
  if (spekMentah.length > 12) {
    return { ok: false, pesan: "Spesifikasi maksimal 12 baris." };
  }

  const spesifikasi: Spesifikasi[] = [];
  for (const item of spekMentah) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { ok: false, pesan: "Baris spesifikasi tidak valid." };
    }
    const baris = item as Record<string, unknown>;
    const label = teks(baris.label);
    const nilai = teks(baris.nilai);
    if (!label && !nilai) continue;
    if (!label || !nilai) {
      return {
        ok: false,
        pesan: "Setiap baris spesifikasi harus punya label dan nilai.",
      };
    }
    if (label.length > 40 || nilai.length > 80) {
      return {
        ok: false,
        pesan: "Label spesifikasi maksimal 40 karakter, nilai maksimal 80.",
      };
    }
    spesifikasi.push({ label, nilai });
  }

  return {
    ok: true,
    nilai: { nama, kode, kategori, keterangan, harga, stok, foto, spesifikasi },
  };
}
