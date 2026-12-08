import "server-only";

import { randomBytes } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { db, firebaseSiap, KOLEKSI_PRODUK } from "@/lib/firebase-admin";
import { hitungTerjualPerProduk } from "@/lib/data/pesanan-server";
import { segarkanKatalog, TAG_KATALOG } from "@/lib/katalog-cache";
import { daftarProduk, type Produk, type Spesifikasi } from "@/lib/produk";
import { validasiProduk, type NilaiProduk } from "@/lib/validasi-produk";

export type HasilProduk = {
  produk: Produk[];
  /** true bila koleksi masih kosong dan yang ditampilkan data contoh. */
  contoh: boolean;
};

export type HasilProdukSatu = {
  produk: Produk | null;
  contoh: boolean;
};

export class GalatProduk extends Error {
  status: number;

  constructor(pesan: string, status = 400) {
    super(pesan);
    this.status = status;
  }
}

function keProduk(id: string, data: Record<string, unknown>): Produk {
  const foto = Array.isArray(data.foto)
    ? data.foto.filter((item): item is string => typeof item === "string")
    : [];

  const spesifikasiMentah = Array.isArray(data.spesifikasi)
    ? data.spesifikasi
    : [];
  const spesifikasi: Spesifikasi[] = [];
  for (const item of spesifikasiMentah) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const baris = item as Record<string, unknown>;
    if (typeof baris.label === "string" && typeof baris.nilai === "string") {
      spesifikasi.push({ label: baris.label, nilai: baris.nilai });
    }
  }

  return {
    id,
    kode: typeof data.kode === "string" ? data.kode : "",
    nama: typeof data.nama === "string" ? data.nama : "",
    kategori: typeof data.kategori === "string" ? data.kategori : "",
    keterangan: typeof data.keterangan === "string" ? data.keterangan : "",
    harga:
      typeof data.harga === "number" && Number.isFinite(data.harga)
        ? data.harga
        : 0,
    stok:
      typeof data.stok === "number" && Number.isInteger(data.stok)
        ? data.stok
        : 0,
    foto,
    spesifikasi,
  };
}

async function bacaProduk(): Promise<HasilProduk> {
  if (!firebaseSiap()) {
    return { produk: daftarProduk, contoh: true };
  }

  const [snap, terjual] = await Promise.all([
    db().collection(KOLEKSI_PRODUK).orderBy("nama").get(),
    hitungTerjualPerProduk(),
  ]);
  return {
    produk: snap.docs.map((dok) => ({
      ...keProduk(dok.id, dok.data() as Record<string, unknown>),
      terjual: terjual[dok.id] ?? 0,
    })),
    contoh: false,
  };
}

async function bacaProdukKatalog(): Promise<HasilProduk> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAG_KATALOG);
  return bacaProduk();
}

/** Data katalog publik. Hanya data Firestore yang disimpan di cache. */
export async function ambilProdukKatalog(): Promise<HasilProduk> {
  if (!firebaseSiap()) return bacaProduk();
  return bacaProdukKatalog();
}

/** Data barang terbaru untuk keranjang dan checkout; tidak memakai cache katalog. */
export async function ambilProdukServer(): Promise<HasilProduk> {
  return bacaProduk();
}

export async function ambilProdukByIdServer(
  id: string,
): Promise<HasilProdukSatu> {
  if (!firebaseSiap()) {
    return {
      produk: daftarProduk.find((item) => item.id === id) ?? null,
      contoh: true,
    };
  }

  const dok = await db().collection(KOLEKSI_PRODUK).doc(id).get();
  if (dok.exists) {
    return {
      produk: keProduk(dok.id, dok.data() as Record<string, unknown>),
      contoh: false,
    };
  }

  return { produk: null, contoh: false };
}

export async function ambilProdukAdmin(): Promise<Produk[]> {
  const [snap, terjual] = await Promise.all([
    db().collection(KOLEKSI_PRODUK).orderBy("nama").get(),
    hitungTerjualPerProduk(),
  ]);
  return snap.docs.map((dok) => ({
    ...keProduk(dok.id, dok.data() as Record<string, unknown>),
    terjual: terjual[dok.id] ?? 0,
  }));
}

/** Daftar admin hanya membawa foto pertama agar tidak mengunduh semua base64. */
export async function ambilProdukAdminRingkas(): Promise<Produk[]> {
  const daftar = await ambilProdukAdmin();
  return daftar.map((produk) => ({
    ...produk,
    foto: produk.foto.slice(0, 1),
  }));
}

export async function ambilProdukByIdAdmin(id: string): Promise<Produk> {
  const dok = await db().collection(KOLEKSI_PRODUK).doc(id).get();
  if (!dok.exists) {
    throw new GalatProduk("Barang tidak ditemukan.", 404);
  }
  return keProduk(dok.id, dok.data() as Record<string, unknown>);
}

async function kodeDipakai(kode: string, kecualiId?: string) {
  const snap = await db()
    .collection(KOLEKSI_PRODUK)
    .where("kode", "==", kode)
    .limit(2)
    .get();
  return snap.docs.some((dok) => dok.id !== kecualiId);
}

function idBaru(nama: string) {
  const dasar =
    nama
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "barang";
  return `${dasar}-${randomBytes(3).toString("hex")}`;
}

export async function buatProdukServer(nilai: NilaiProduk): Promise<Produk> {
  if (await kodeDipakai(nilai.kode)) {
    throw new GalatProduk(`Kode ${nilai.kode} sudah dipakai barang lain.`, 409);
  }

  const id = idBaru(nilai.nama);
  const waktu = new Date().toISOString();
  await db()
    .collection(KOLEKSI_PRODUK)
    .doc(id)
    .create({ ...nilai, dibuatPada: waktu, diperbaruiPada: waktu });

  segarkanKatalog();
  return { id, ...nilai };
}

export async function ubahProdukServer(
  id: string,
  nilai: NilaiProduk,
): Promise<Produk> {
  const ref = db().collection(KOLEKSI_PRODUK).doc(id);
  const dok = await ref.get();
  if (!dok.exists) {
    throw new GalatProduk("Barang tidak ditemukan.", 404);
  }

  if (await kodeDipakai(nilai.kode, id)) {
    throw new GalatProduk(`Kode ${nilai.kode} sudah dipakai barang lain.`, 409);
  }

  await ref.update({
    ...nilai,
    diperbaruiPada: new Date().toISOString(),
  });

  segarkanKatalog();
  return { id, ...nilai };
}

export async function ubahStokServer(
  id: string,
  stok: number,
): Promise<void> {
  if (!Number.isSafeInteger(stok) || stok < 0 || stok > 1_000_000) {
    throw new GalatProduk("Stok harus bilangan bulat 0 atau lebih.", 400);
  }

  const ref = db().collection(KOLEKSI_PRODUK).doc(id);
  const dok = await ref.get();
  if (!dok.exists) {
    throw new GalatProduk("Barang tidak ditemukan.", 404);
  }

  await ref.update({ stok, diperbaruiPada: new Date().toISOString() });
  segarkanKatalog();
}

export async function hapusProdukServer(id: string): Promise<void> {
  const ref = db().collection(KOLEKSI_PRODUK).doc(id);
  const dok = await ref.get();
  if (!dok.exists) {
    throw new GalatProduk("Barang tidak ditemukan.", 404);
  }
  await ref.delete();
  segarkanKatalog();
}

export async function isiContohServer(): Promise<number> {
  const koleksi = db().collection(KOLEKSI_PRODUK);
  const cek = await koleksi.limit(1).get();
  if (!cek.empty) {
    throw new GalatProduk(
      "Sudah ada barang di database. Kosongkan dulu sebelum memuat contoh.",
      409,
    );
  }

  const waktu = new Date().toISOString();
  const batch = db().batch();
  for (const produk of daftarProduk) {
    const { id, ...isi } = produk;
    batch.set(koleksi.doc(id), {
      ...isi,
      dibuatPada: waktu,
      diperbaruiPada: waktu,
    });
  }
  await batch.commit();
  segarkanKatalog();
  return daftarProduk.length;
}

/** Validasi input lalu buat barang. Dipakai route admin. */
export async function buatProdukDariInput(input: unknown): Promise<Produk> {
  const hasil = validasiProduk(input);
  if (!hasil.ok) throw new GalatProduk(hasil.pesan, 400);
  return buatProdukServer(hasil.nilai);
}

/** Validasi input lalu ubah barang. Dipakai route admin. */
export async function ubahProdukDariInput(
  id: string,
  input: unknown,
): Promise<Produk> {
  const hasil = validasiProduk(input);
  if (!hasil.ok) throw new GalatProduk(hasil.pesan, 400);
  return ubahProdukServer(id, hasil.nilai);
}
