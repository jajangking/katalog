import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { FormulirCheckout } from "@/components/formulir-checkout";
import { PanelGalat } from "@/components/panel-galat";
import { ambilProdukByIdServer } from "@/lib/data/produk-server";

export const metadata: Metadata = {
  title: "Pesan barang",
  description:
    "Isi nama, nomor HP, dan lokasi pengiriman, lalu pilih tanya dulu, QRIS, atau COD.",
};

async function IsiOrder({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;

  const hasil = await ambilProdukByIdServer(id).catch((error) => {
    console.error("Gagal memuat barang untuk pesanan:", error);
    return null;
  });

  if (!hasil) {
    return (
      <PanelGalat pesan="Barang gagal dimuat. Periksa koneksi lalu muat ulang halaman." />
    );
  }

  const produk = hasil.produk;
  if (!produk) notFound();

  return (
    <FormulirCheckout
      barang={[
        {
          id: produk.id,
          nama: produk.nama,
          kode: produk.kode,
          harga: produk.harga,
          jumlah: 1,
        },
      ]}
      produk={[produk]}
    />
  );
}

export default function Page({ params }: PageProps<"/order/[id]">) {
  return (
    <div className="max-w-4xl">
      <Link
        href="/"
        className="text-sm text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
      >
        Kembali ke katalog
      </Link>

      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-tinta sm:text-3xl">
        Pesan barang
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-tinta-lembut">
        Isi data penerima, lalu pilih cara pemesanan: tanya dulu, QRIS, atau
        COD.
      </p>

      <Suspense
        fallback={
          <p className="mt-6 text-sm text-tinta-lembut">Memuat barang…</p>
        }
      >
        <IsiOrder params={params} />
      </Suspense>
    </div>
  );
}
