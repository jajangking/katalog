"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { FormulirCheckout } from "@/components/formulir-checkout";
import type { Produk } from "@/lib/produk";
import type { BarisPesanan } from "@/lib/pesanan";
import {
  KERANJANG_KOSONG,
  bacaSesi,
  keranjangSnapshot,
  langgananPenyimpanan,
  simpanKeranjang,
} from "@/lib/penyimpanan";

const selaluSiap = () => true;
const belumSiap = () => false;

export function CheckoutKeranjang({ produk }: { produk: Produk[] }) {
  const sesi = useSyncExternalStore(langgananPenyimpanan, bacaSesi, () => null);
  const keranjang = useSyncExternalStore(
    langgananPenyimpanan,
    () => keranjangSnapshot(sesi),
    () => KERANJANG_KOSONG,
  );
  const siap = useSyncExternalStore(
    langgananPenyimpanan,
    selaluSiap,
    belumSiap,
  );
  const [barangTetap, setBarangTetap] = useState<BarisPesanan[] | null>(null);

  const barangKeranjang = useMemo<BarisPesanan[]>(
    () =>
      produk
        .map((item) => ({
          id: item.id,
          nama: item.nama,
          kode: item.kode,
          harga: item.harga,
          jumlah: keranjang[item.id] ?? 0,
        }))
        .filter((item) => item.jumlah > 0),
    [produk, keranjang],
  );
  const barang = barangTetap ?? barangKeranjang;

  const produkTerkait = useMemo(() => {
    const dipakai = new Set(barang.map((item) => item.id));
    return produk.filter((item) => dipakai.has(item.id));
  }, [produk, barang]);

  function pesananDibuat(telepon: string) {
    setBarangTetap(barang);
    simpanKeranjang(telepon, {});
    if (sesi && sesi !== telepon) simpanKeranjang(sesi, {});
  }

  function ubahData(telepon: string) {
    const kembali: Record<string, number> = {};
    for (const item of barang) {
      kembali[item.id] = (kembali[item.id] ?? 0) + item.jumlah;
    }
    simpanKeranjang(telepon, kembali);
    setBarangTetap(null);
  }

  if (!siap) {
    return (
      <p className="mt-6 text-sm text-tinta-lembut">Memuat keranjang…</p>
    );
  }

  if (barang.length === 0) {
    return (
      <div className="mt-6 rounded-sm border border-dashed border-garis-kuat px-4 py-12 text-center">
        <p className="text-base text-tinta">
          Belum ada barang untuk di-checkout.
        </p>
        <p className="mt-1 text-sm text-tinta-lembut">
          Kembali ke keranjang, periksa jumlah barang, lalu lanjutkan lagi.
        </p>
        <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
          <Link
            href="/keranjang"
            className="inline-flex h-11 items-center justify-center rounded-sm bg-aksen px-4 text-sm text-white"
          >
            Buka keranjang
          </Link>
          <Link
            href="/pesanan"
            className="inline-flex h-11 items-center justify-center rounded-sm border border-garis-kuat px-4 text-sm text-tinta hover:border-aksen"
          >
            Lihat pesanan saya
          </Link>
        </div>
      </div>
    );
  }

  return (
    <FormulirCheckout
      barang={barang}
      produk={produkTerkait}
      onPesananDibuat={pesananDibuat}
      onUbahData={ubahData}
    />
  );
}
