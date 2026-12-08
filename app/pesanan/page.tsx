import type { Metadata } from "next";
import { DaftarPesanan } from "@/components/daftar-pesanan";

export const metadata: Metadata = {
  title: "Pesanan saya",
  description:
    "Riwayat dan status pesanan, dibuka dengan nomor HP yang dipakai saat memesan.",
};

export default function Page() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight text-tinta sm:text-3xl">
        Pesanan saya
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-tinta-lembut">
        Riwayat diambil dari server. Masukkan nomor HP yang dipakai saat memesan
        untuk membukanya. Status diperbarui penjual.
      </p>

      <DaftarPesanan />
    </div>
  );
}
