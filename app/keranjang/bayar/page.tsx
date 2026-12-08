import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckoutKeranjang } from "@/components/checkout-keranjang";
import { PanelGalat } from "@/components/panel-galat";
import { ambilProdukServer } from "@/lib/data/produk-server";

export const metadata: Metadata = {
  title: "Isi data pesanan",
  description:
    "Isi nama, nomor HP, dan lokasi, lalu pilih tanya dulu, QRIS, atau COD untuk seluruh barang di keranjang.",
  robots: { index: false },
};

async function IsiPembayaran() {
  await connection();

  const hasil = await ambilProdukServer().catch((error) => {
    console.error("Gagal memuat data pembayaran:", error);
    return null;
  });

  if (!hasil) {
    return (
      <PanelGalat pesan="Data barang gagal dimuat. Periksa koneksi lalu muat ulang halaman." />
    );
  }

  return <CheckoutKeranjang produk={hasil.produk} />;
}

export default function Page() {
  return (
    <div className="max-w-4xl">
      <Link
        href="/keranjang"
        className="text-sm text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
      >
        Kembali ke keranjang
      </Link>

      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-tinta sm:text-3xl">
        Isi data pesanan
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-tinta-lembut">
        Satu pesanan untuk semua barang di keranjang. Pilih tanya dulu, QRIS,
        atau COD.
      </p>

      <Suspense
        fallback={
          <p className="mt-6 text-sm text-tinta-lembut">Memuat data pesanan…</p>
        }
      >
        <IsiPembayaran />
      </Suspense>
    </div>
  );
}
