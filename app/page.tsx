import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { KatalogEksplorasi } from "@/components/katalog-eksplorasi";
import { PanelGalat } from "@/components/panel-galat";
import { StatistikPengunjung } from "@/components/statistik-pengunjung";
import { ambilProdukServer } from "@/lib/data/produk-server";

export const metadata: Metadata = {
  title: "Katalog barang",
  description:
    "Cari barang berdasarkan nama atau keterangan, lalu saring kategori dan rentang harga.",
};

function KatalogMemuat() {
  return (
    <>
      <p role="status" className="mt-6 text-sm text-tinta-lembut">
        Memuat katalog…
      </p>
      <div aria-hidden="true" className="mt-3 grid grid-cols-2 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-64 rounded-sm border border-garis bg-permukaan"
          />
        ))}
      </div>
    </>
  );
}

async function KatalogIsi() {
  await connection();

  const hasil = await ambilProdukServer().catch((error) => {
    console.error("Gagal memuat katalog:", error);
    return null;
  });

  if (!hasil) {
    return (
      <PanelGalat pesan="Katalog gagal dimuat dari database. Periksa koneksi lalu muat ulang halaman." />
    );
  }

  if (hasil.produk.length === 0) {
    return (
      <p className="mt-6 rounded-sm border border-garis bg-permukaan p-4 text-sm text-tinta-lembut">
        Belum ada barang yang dijual. Kembali lagi nanti.
      </p>
    );
  }

  return (
    <>
      {hasil.contoh ? (
        <p className="mt-4 rounded-sm border border-garis bg-permukaan p-3 text-sm text-tinta-lembut">
          Database belum dikonfigurasi. Menampilkan barang contoh; pesanan
          belum bisa diproses sampai database diisi.
        </p>
      ) : null}
      <KatalogEksplorasi produk={hasil.produk} />
    </>
  );
}

export default function Page() {
  return (
    <>
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight text-tinta sm:text-4xl">
          Katalog barang
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-tinta-lembut sm:mt-3 sm:text-base">
          Cari barang berdasarkan nama atau keterangan, lalu saring kategori dan
          rentang harga.
        </p>
        <StatistikPengunjung tampilan="publik" />
      </div>

      <Suspense fallback={<KatalogMemuat />}>
        <KatalogIsi />
      </Suspense>
    </>
  );
}
