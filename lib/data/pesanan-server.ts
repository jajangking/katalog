import "server-only";

import { randomBytes } from "node:crypto";
import type { Transaction } from "firebase-admin/firestore";
import {
  db,
  firebaseSiap,
  KOLEKSI_PESANAN,
  KOLEKSI_PRODUK,
} from "@/lib/firebase-admin";
import { segarkanKatalog } from "@/lib/katalog-cache";
import type {
  BarisPesanan,
  MetodePembayaran,
  PesananServer,
  StatusPesanan,
} from "@/lib/pesanan";
import { transisiStatus } from "@/lib/pesanan";
import { normalisasiTelepon, teleponValid } from "@/lib/telepon";

type BarisInput = { id: string; jumlah: number };

type PesananValid = {
  nama: string;
  telepon: string;
  lokasi: string;
  metode: MetodePembayaran;
  barang: BarisInput[];
};

type KekuranganStok = {
  id: string;
  nama: string;
  sisa: number;
};

export class GalatPesanan extends Error {
  status: number;
  kekurangan?: KekuranganStok[];

  constructor(
    pesan: string,
    status = 400,
    kekurangan?: KekuranganStok[],
  ) {
    super(pesan);
    this.status = status;
    this.kekurangan = kekurangan;
  }
}

const STATUS_VALID: StatusPesanan[] = [
  "menunggu",
  "diproses",
  "dikirim",
  "selesai",
  "dibatalkan",
];

function statusValid(nilai: unknown): nilai is StatusPesanan {
  return typeof nilai === "string" && STATUS_VALID.includes(nilai as StatusPesanan);
}

function metodeValid(nilai: unknown): nilai is MetodePembayaran {
  return nilai === "qris" || nilai === "cod" || nilai === "tanya";
}

function kePesanan(id: string, data: Record<string, unknown>): PesananServer {
  const metode = metodeValid(data.metode) ? data.metode : "tanya";
  const barangMentah = Array.isArray(data.barang) ? data.barang : [];
  const barang: BarisPesanan[] = [];

  for (const item of barangMentah) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const baris = item as Record<string, unknown>;
    if (typeof baris.id !== "string" || typeof baris.nama !== "string") continue;
    barang.push({
      id: baris.id,
      nama: baris.nama,
      kode: typeof baris.kode === "string" ? baris.kode : "",
      harga: typeof baris.harga === "number" ? baris.harga : 0,
      jumlah: typeof baris.jumlah === "number" ? baris.jumlah : 0,
    });
  }

  return {
    kode: typeof data.kode === "string" ? data.kode : id,
    dibuatPada:
      typeof data.dibuatPada === "string"
        ? data.dibuatPada
        : new Date(0).toISOString(),
    status: statusValid(data.status) ? data.status : "menunggu",
    metode,
    nama: typeof data.nama === "string" ? data.nama : "",
    telepon: typeof data.telepon === "string" ? data.telepon : "",
    lokasi: typeof data.lokasi === "string" ? data.lokasi : "",
    barang,
    total: typeof data.total === "number" ? data.total : 0,
    stokDikunci:
      typeof data.stokDikunci === "boolean"
        ? data.stokDikunci
        : metode !== "tanya",
    stokDikembalikan: data.stokDikembalikan === true,
    diperbaruiPada:
      typeof data.diperbaruiPada === "string" ? data.diperbaruiPada : undefined,
    dibatalkanPada:
      typeof data.dibatalkanPada === "string" ? data.dibatalkanPada : undefined,
    dibatalkanOleh:
      data.dibatalkanOleh === "pelanggan" || data.dibatalkanOleh === "admin"
        ? data.dibatalkanOleh
        : undefined,
  };
}

function validasiPesanan(input: unknown): PesananValid {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new GalatPesanan("Data pesanan tidak valid.", 400);
  }

  const data = input as Record<string, unknown>;
  const nama = typeof data.nama === "string" ? data.nama.trim() : "";
  if (nama.length < 2 || nama.length > 60) {
    throw new GalatPesanan("Nama penerima harus 2–60 karakter.", 400);
  }

  const telepon = normalisasiTelepon(
    typeof data.telepon === "string" ? data.telepon : "",
  );
  if (!teleponValid(telepon)) {
    throw new GalatPesanan(
      "Nomor HP tidak valid. Contoh: 081234567890.",
      400,
    );
  }

  const lokasi = typeof data.lokasi === "string" ? data.lokasi.trim() : "";
  if (lokasi.length > 200) {
    throw new GalatPesanan("Lokasi maksimal 200 karakter.", 400);
  }

  if (!metodeValid(data.metode)) {
    throw new GalatPesanan("Metode pembayaran tidak dikenal.", 400);
  }

  const barangMentah = Array.isArray(data.barang) ? data.barang : [];
  if (barangMentah.length < 1 || barangMentah.length > 50) {
    throw new GalatPesanan("Pilih 1–50 barang.", 400);
  }

  const idDipakai = new Set<string>();
  const barang: BarisInput[] = [];

  for (const item of barangMentah) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new GalatPesanan("Daftar barang tidak valid.", 400);
    }
    const baris = item as Record<string, unknown>;
    const id = typeof baris.id === "string" ? baris.id.trim() : "";
    if (!id || id.length > 80) {
      throw new GalatPesanan("Ada barang dengan ID tidak valid.", 400);
    }
    if (idDipakai.has(id)) {
      throw new GalatPesanan(
        "Barang yang sama muncul lebih dari sekali.",
        400,
      );
    }
    idDipakai.add(id);

    const jumlah = Number(baris.jumlah);
    if (!Number.isSafeInteger(jumlah) || jumlah < 1 || jumlah > 1_000_000) {
      throw new GalatPesanan(
        "Jumlah barang harus bilangan bulat 1–1.000.000.",
        400,
      );
    }

    barang.push({ id, jumlah });
  }

  return { nama, telepon, lokasi, metode: data.metode, barang };
}

function buatKodePesanan() {
  const sekarang = new Date();
  const tanggal = [
    String(sekarang.getFullYear()).slice(2),
    String(sekarang.getMonth() + 1).padStart(2, "0"),
    String(sekarang.getDate()).padStart(2, "0"),
  ].join("");
  const acak = randomBytes(4).toString("hex").toUpperCase();
  return `KAT-${tanggal}-${acak}`;
}

async function kembalikanStok(
  tx: Transaction,
  pesanan: PesananServer,
  waktu: string,
) {
  const jumlahPerBarang = new Map<string, number>();
  for (const item of pesanan.barang) {
    jumlahPerBarang.set(
      item.id,
      (jumlahPerBarang.get(item.id) ?? 0) + item.jumlah,
    );
  }

  const idBarang = [...jumlahPerBarang.keys()];
  const refs = idBarang.map((id) =>
    db().collection(KOLEKSI_PRODUK).doc(id),
  );
  const dokumen = await Promise.all(refs.map((ref) => tx.get(ref)));

  for (let index = 0; index < refs.length; index += 1) {
    const dok = dokumen[index];
    if (!dok.exists) continue;
    const data = dok.data() as Record<string, unknown>;
    const stokSekarang =
      typeof data.stok === "number" && Number.isInteger(data.stok)
        ? data.stok
        : 0;
    const jumlah = jumlahPerBarang.get(idBarang[index]) ?? 0;
    tx.update(refs[index], {
      stok: stokSekarang + jumlah,
      diperbaruiPada: waktu,
    });
  }
}

export async function buatPesananServer(
  input: unknown,
): Promise<PesananServer> {
  if (!firebaseSiap()) {
    throw new GalatPesanan(
      "Database belum dikonfigurasi. Hubungi penjual.",
      503,
    );
  }

  const nilai = validasiPesanan(input);
  const kode = buatKodePesanan();
  const orderRef = db().collection(KOLEKSI_PESANAN).doc(kode);

  const pesanan = await db().runTransaction(async (tx) => {
    const refs = nilai.barang.map((item) =>
      db().collection(KOLEKSI_PRODUK).doc(item.id),
    );
    const dokumen = await Promise.all(refs.map((ref) => tx.get(ref)));

    const barang: BarisPesanan[] = [];
    const kekurangan: KekuranganStok[] = [];
    let total = 0;

    for (let index = 0; index < refs.length; index += 1) {
      const dok = dokumen[index];
      const jumlah = nilai.barang[index].jumlah;

      if (!dok.exists) {
        throw new GalatPesanan(
          "Ada barang yang sudah tidak tersedia. Muat ulang katalog.",
          409,
        );
      }

      const data = dok.data() as Record<string, unknown>;
      const nama = typeof data.nama === "string" ? data.nama : "Barang";
      const kodeBarang = typeof data.kode === "string" ? data.kode : "";
      const harga =
        typeof data.harga === "number" && Number.isFinite(data.harga)
          ? data.harga
          : null;
      const stok =
        typeof data.stok === "number" && Number.isInteger(data.stok)
          ? data.stok
          : 0;

      if (harga === null) {
        throw new GalatPesanan(
          `Harga ${nama} tidak valid. Hubungi penjual.`,
          409,
        );
      }

      if (stok < jumlah) {
        kekurangan.push({ id: dok.id, nama, sisa: Math.max(0, stok) });
      }

      barang.push({
        id: dok.id,
        nama,
        kode: kodeBarang,
        harga,
        jumlah,
      });
      total += harga * jumlah;
    }

    if (kekurangan.length > 0) {
      throw new GalatPesanan(
        "Stok tidak cukup untuk sebagian barang.",
        409,
        kekurangan,
      );
    }

    if (nilai.metode === "qris" && total <= 0) {
      throw new GalatPesanan(
        "QRIS tidak bisa dipakai untuk total nol. Pilih tanya dulu atau COD.",
        400,
      );
    }

    const waktu = new Date().toISOString();
    const stokDikunci = nilai.metode !== "tanya";
    const pesanan: PesananServer = {
      kode,
      dibuatPada: waktu,
      status: "menunggu",
      metode: nilai.metode,
      nama: nilai.nama,
      telepon: nilai.telepon,
      lokasi: nilai.lokasi,
      barang,
      total,
      stokDikunci,
      stokDikembalikan: false,
    };

    tx.create(orderRef, pesanan);

    if (stokDikunci) {
      for (let index = 0; index < refs.length; index += 1) {
        const data = dokumen[index].data() as Record<string, unknown>;
        const stok =
          typeof data.stok === "number" && Number.isInteger(data.stok)
            ? data.stok
            : 0;
        tx.update(refs[index], {
          stok: stok - nilai.barang[index].jumlah,
          diperbaruiPada: waktu,
        });
      }
    }

    return pesanan;
  });

  if (pesanan.stokDikunci) segarkanKatalog();
  return pesanan;
}

/** Jumlah unit yang sudah terjual (pesanan berstatus selesai), per id barang. */
export async function hitungTerjualPerProduk(): Promise<
  Record<string, number>
> {
  if (!firebaseSiap()) return {};

  try {
    const snap = await db()
      .collection(KOLEKSI_PESANAN)
      .where("status", "==", "selesai")
      .get();

    const hasil: Record<string, number> = {};
    for (const dok of snap.docs) {
      const data = dok.data() as Record<string, unknown>;
      const barang = Array.isArray(data.barang) ? data.barang : [];
      for (const item of barang) {
        if (!item || typeof item !== "object" || Array.isArray(item)) continue;
        const baris = item as Record<string, unknown>;
        if (typeof baris.id !== "string" || baris.id === "") continue;
        if (
          typeof baris.jumlah !== "number" ||
          !Number.isInteger(baris.jumlah) ||
          baris.jumlah <= 0
        ) {
          continue;
        }
        hasil[baris.id] = (hasil[baris.id] ?? 0) + baris.jumlah;
      }
    }
    return hasil;
  } catch (error) {
    console.error("Gagal menghitung jumlah terjual:", error);
    return {};
  }
}

export async function ambilPesananByTelepon(
  teleponInput: string,
): Promise<PesananServer[]> {
  if (!firebaseSiap()) {
    throw new GalatPesanan(
      "Database belum dikonfigurasi. Hubungi penjual.",
      503,
    );
  }

  const telepon = normalisasiTelepon(teleponInput);
  if (!teleponValid(telepon)) {
    throw new GalatPesanan("Nomor HP tidak valid.", 400);
  }

  const snap = await db()
    .collection(KOLEKSI_PESANAN)
    .where("telepon", "==", telepon)
    .limit(100)
    .get();

  return snap.docs
    .map((dok) => kePesanan(dok.id, dok.data() as Record<string, unknown>))
    .sort((a, b) => b.dibuatPada.localeCompare(a.dibuatPada));
}

export async function ambilSemuaPesanan(): Promise<PesananServer[]> {
  if (!firebaseSiap()) {
    throw new GalatPesanan(
      "Database belum dikonfigurasi. Isi environment Firebase lalu mulai ulang server.",
      503,
    );
  }

  const snap = await db()
    .collection(KOLEKSI_PESANAN)
    .orderBy("dibuatPada", "desc")
    .limit(300)
    .get();

  return snap.docs.map((dok) =>
    kePesanan(dok.id, dok.data() as Record<string, unknown>),
  );
}

export async function ubahStatusPesanan(
  kode: string,
  statusBaruInput: unknown,
): Promise<void> {
  if (!firebaseSiap()) {
    throw new GalatPesanan(
      "Database belum dikonfigurasi. Isi environment Firebase lalu mulai ulang server.",
      503,
    );
  }

  if (!statusValid(statusBaruInput)) {
    throw new GalatPesanan("Status pesanan tidak dikenal.", 400);
  }
  const statusBaru = statusBaruInput;

  const orderRef = db().collection(KOLEKSI_PESANAN).doc(kode);
  let perluSegarkan = false;

  await db().runTransaction(async (tx) => {
    const dok = await tx.get(orderRef);
    if (!dok.exists) {
      throw new GalatPesanan("Pesanan tidak ditemukan.", 404);
    }

    const pesanan = kePesanan(
      dok.id,
      dok.data() as Record<string, unknown>,
    );
    if (pesanan.status === statusBaru) return;

    if (!transisiStatus[pesanan.status].includes(statusBaru)) {
      throw new GalatPesanan(
        `Status tidak bisa diubah dari ${pesanan.status} ke ${statusBaru}.`,
        409,
      );
    }

    const waktu = new Date().toISOString();
    let stokDikembalikan = pesanan.stokDikembalikan;

    if (
      statusBaru === "dibatalkan" &&
      pesanan.stokDikunci &&
      !pesanan.stokDikembalikan
    ) {
      await kembalikanStok(tx, pesanan, waktu);
      stokDikembalikan = true;
    }

    const perubahan: Record<string, unknown> = {
      status: statusBaru,
      diperbaruiPada: waktu,
      stokDikembalikan,
    };

    if (statusBaru === "dibatalkan") {
      perubahan.dibatalkanPada = waktu;
      perubahan.dibatalkanOleh = "admin";
    }

    if (
      statusBaru === "selesai" ||
      (statusBaru === "dibatalkan" &&
        stokDikembalikan !== pesanan.stokDikembalikan)
    ) {
      perluSegarkan = true;
    }

    tx.update(orderRef, perubahan);
  });

  if (perluSegarkan) segarkanKatalog();
}

export async function batalkanPesananPelanggan(
  kode: string,
  teleponInput: unknown,
): Promise<void> {
  if (!firebaseSiap()) {
    throw new GalatPesanan(
      "Database belum dikonfigurasi. Hubungi penjual.",
      503,
    );
  }

  const telepon = normalisasiTelepon(
    typeof teleponInput === "string" ? teleponInput : "",
  );
  if (!teleponValid(telepon)) {
    throw new GalatPesanan("Nomor HP tidak valid.", 400);
  }

  const orderRef = db().collection(KOLEKSI_PESANAN).doc(kode);
  let perluSegarkan = false;

  await db().runTransaction(async (tx) => {
    const dok = await tx.get(orderRef);
    if (!dok.exists) {
      throw new GalatPesanan("Pesanan tidak ditemukan.", 404);
    }

    const pesanan = kePesanan(
      dok.id,
      dok.data() as Record<string, unknown>,
    );

    if (pesanan.telepon !== telepon) {
      throw new GalatPesanan("Nomor HP tidak cocok dengan pesanan.", 403);
    }

    if (pesanan.status === "dibatalkan") return;

    if (pesanan.status !== "menunggu") {
      throw new GalatPesanan(
        "Pesanan sudah diproses. Hubungi penjual lewat WhatsApp untuk membatalkan.",
        409,
      );
    }

    const waktu = new Date().toISOString();
    let stokDikembalikan = pesanan.stokDikembalikan;

    if (pesanan.stokDikunci && !pesanan.stokDikembalikan) {
      await kembalikanStok(tx, pesanan, waktu);
      stokDikembalikan = true;
      perluSegarkan = true;
    }

    tx.update(orderRef, {
      status: "dibatalkan",
      stokDikembalikan,
      dibatalkanPada: waktu,
      dibatalkanOleh: "pelanggan",
      diperbaruiPada: waktu,
    });
  });

  if (perluSegarkan) segarkanKatalog();
}
