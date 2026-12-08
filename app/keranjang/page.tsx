import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { KeranjangBelanja } from "@/components/keranjang-belanja";
import { PanelGalat } from "@/components/panel-galat";
import { ambilProdukServer } from "@/lib/data/produk-server";

export const metadata: Metadata = {
  title: "Keranjang",
  description:
    "Periksa jumlah barang di keranjang, lalu lanjut mengisi data pemesan.",
};

async function IsiKeranjang() {
  await connection();

  const hasil = await ambilProdukServer().catch((error) => {
    console.error("Gagal memuat keranjang:", error);
    return null;
  });

  if (!hasil) {
    return (
      <PanelGalat pesan="Data barang gagal dimuat. Periksa koneksi lalu muat ulang halaman." />
    );
  }

  return <KeranjangBelanja produk={hasil.produk} />;
}

export default function Page() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight text-tinta sm:text-3xl">
        Keranjang
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-tinta-lembut">
        Periksa jumlah barang, lalu lanjut mengisi data pemesan. Semua barang
        dikirim dalam satu pesanan dan satu pesan WhatsApp.
      </p>

      <Suspense
        fallback={
          <p className="mt-6 text-sm text-tinta-lembut">Memuat keranjang…</p>
        }
      >
        <IsiKeranjang />
      </Suspense>
    </div>
  );
}
