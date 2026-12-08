export type MetodePembayaran = "qris" | "cod" | "tanya";

export type StatusPesanan =
  | "menunggu"
  | "diproses"
  | "dikirim"
  | "selesai"
  | "dibatalkan";

export type BarisPesanan = {
  id: string;
  nama: string;
  kode: string;
  harga: number;
  jumlah: number;
};

export type Pesanan = {
  kode: string;
  dibuatPada: string;
  status: StatusPesanan;
  metode: MetodePembayaran;
  nama: string;
  telepon: string;
  lokasi: string;
  barang: BarisPesanan[];
  total: number;
};

/** Pesanan dari server, termasuk penanda stok dan jejak pembatalan. */
export type PesananServer = Pesanan & {
  stokDikunci: boolean;
  stokDikembalikan: boolean;
  diperbaruiPada?: string;
  dibatalkanPada?: string;
  dibatalkanOleh?: "pelanggan" | "admin";
};

export const labelStatus: Record<StatusPesanan, string> = {
  menunggu: "Menunggu konfirmasi",
  diproses: "Diproses",
  dikirim: "Dikirim",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

export const warnaStatus: Record<StatusPesanan, string> = {
  menunggu: "border-garis-kuat text-tinta-lembut",
  diproses: "border-aksen text-aksen",
  dikirim: "border-aksen text-aksen",
  selesai: "border-aksen bg-aksen-lembut text-aksen",
  dibatalkan: "border-garis-kuat text-peringatan",
};

export const labelMetode: Record<MetodePembayaran, string> = {
  qris: "QRIS",
  cod: "COD (bayar di tempat)",
  tanya: "Tanya dulu via WhatsApp",
};

/** Status yang boleh dipilih berikutnya. Dibatalkan bersifat final. */
export const transisiStatus: Record<StatusPesanan, StatusPesanan[]> = {
  menunggu: ["diproses", "dikirim", "selesai", "dibatalkan"],
  diproses: ["dikirim", "selesai", "dibatalkan"],
  dikirim: ["selesai", "dibatalkan"],
  selesai: [],
  dibatalkan: [],
};

export const labelAksiStatus: Partial<Record<StatusPesanan, string>> = {
  diproses: "Proses",
  dikirim: "Kirim",
  selesai: "Selesaikan",
  dibatalkan: "Batalkan",
};
