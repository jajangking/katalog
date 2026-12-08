"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import type { Produk } from "@/lib/produk";
import { formatRupiah } from "@/lib/produk";
import {
  KERANJANG_KOSONG,
  bacaSesi,
  keranjangSnapshot,
  langgananPenyimpanan,
  simpanKeranjang,
} from "@/lib/penyimpanan";

const selaluSiap = () => true;
const belumSiap = () => false;

export function KeranjangBelanja({ produk }: { produk: Produk[] }) {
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

  const item = useMemo(
    () =>
      produk
        .map((barang) => ({
          produk: barang,
          jumlah: keranjang[barang.id] ?? 0,
        }))
        .filter((baris) => baris.jumlah > 0),
    [produk, keranjang],
  );

  const total = useMemo(
    () =>
      item.reduce(
        (jumlah, baris) => jumlah + baris.produk.harga * baris.jumlah,
        0,
      ),
    [item],
  );

  const adaMasalahStok = item.some(
    (baris) => baris.jumlah > baris.produk.stok,
  );

  function ubahJumlah(id: string, selisih: number) {
    const barang = produk.find((item) => item.id === id);
    if (!barang) return;

    const sekarang = keranjangSnapshot(sesi);
    const jumlah = Math.min(
      (sekarang[id] ?? 0) + selisih,
      Math.max(barang.stok, 0),
    );
    const baru: Record<string, number> = { ...sekarang };

    if (jumlah > 0) baru[id] = jumlah;
    else delete baru[id];

    simpanKeranjang(sesi, baru);
  }

  function hapusBarang(id: string) {
    const baru: Record<string, number> = { ...keranjangSnapshot(sesi) };
    delete baru[id];
    simpanKeranjang(sesi, baru);
  }

  function kosongkan() {
    simpanKeranjang(sesi, {});
  }

  if (!siap) {
    return (
      <p className="mt-6 text-sm text-tinta-lembut">Memuat keranjang…</p>
    );
  }

  if (item.length === 0) {
    return (
      <div className="mt-6 rounded-sm border border-dashed border-garis-kuat px-4 py-12 text-center">
        <p className="text-base text-tinta">Keranjang masih kosong.</p>
        <p className="mt-1 text-sm text-tinta-lembut">
          Buka detail barang di katalog, lalu tekan Masukkan keranjang.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex h-11 items-center justify-center rounded-sm bg-aksen px-4 text-sm text-white"
        >
          Lihat katalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <ul className="divide-y divide-garis border-y border-garis">
        {item.map((baris) => (
          <li
            key={baris.produk.id}
            className="flex gap-3 py-4 sm:gap-4"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- gambar tersimpan sebagai data URI base64 */}
            <img
              src={baris.produk.foto[0]}
              alt={`Foto ${baris.produk.nama}`}
              loading="lazy"
              decoding="async"
              className="h-20 w-24 flex-none rounded-sm border border-garis object-cover sm:h-24 sm:w-32"
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="font-mono text-[10px] uppercase tracking-widest text-aksen">
                {baris.produk.kategori} · {baris.produk.kode}
              </p>
              <Link
                href={`/order/${baris.produk.id}`}
                className="mt-1 break-words text-sm font-semibold leading-snug text-tinta underline decoration-transparent underline-offset-4 hover:decoration-aksen sm:text-base"
              >
                {baris.produk.nama}
              </Link>
              <p className="mt-1 text-sm tabular-nums text-tinta-lembut">
                {formatRupiah(baris.produk.harga)} per barang
              </p>
              {baris.jumlah > baris.produk.stok ? (
                <p className="mt-1 text-xs text-peringatan">
                  {baris.produk.stok === 0
                    ? "Stok habis. Hapus barang ini untuk melanjutkan."
                    : `Jumlah melebihi stok (tersisa ${baris.produk.stok}). Kurangi untuk melanjutkan.`}
                </p>
              ) : null}

              <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                <div className="flex items-center rounded-sm border border-garis-kuat">
                  <button
                    type="button"
                    onClick={() => ubahJumlah(baris.produk.id, -1)}
                    aria-label={`Kurangi jumlah ${baris.produk.nama}`}
                    className="flex h-11 w-11 items-center justify-center text-lg leading-none text-tinta hover:bg-aksen-lembut"
                  >
                    −
                  </button>
                  <span
                    aria-live="polite"
                    className="w-9 text-center text-sm tabular-nums text-tinta"
                  >
                    {baris.jumlah}
                  </span>
                  <button
                    type="button"
                    onClick={() => ubahJumlah(baris.produk.id, 1)}
                    disabled={baris.jumlah >= baris.produk.stok}
                    aria-label={`Tambah jumlah ${baris.produk.nama}`}
                    className="flex h-11 w-11 items-center justify-center text-lg leading-none text-tinta hover:bg-aksen-lembut disabled:cursor-not-allowed disabled:text-garis-kuat disabled:hover:bg-transparent"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => hapusBarang(baris.produk.id)}
                  className="h-11 px-2 text-sm text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:text-tinta hover:decoration-aksen"
                >
                  Hapus
                </button>
                <p className="ml-auto text-sm font-semibold tabular-nums text-tinta">
                  {formatRupiah(baris.produk.harga * baris.jumlah)}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <button
          type="button"
          onClick={kosongkan}
          className="h-11 self-start text-sm text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:text-tinta hover:decoration-aksen"
        >
          Kosongkan keranjang
        </button>

        <div className="w-full sm:w-72">
          <div className="flex justify-between gap-3 border-t border-garis-kuat pt-3 text-base font-semibold">
            <span className="text-tinta">Total</span>
            <span className="tabular-nums text-tinta">{formatRupiah(total)}</span>
          </div>
          <p className="mt-1 text-xs text-tinta-lembut">
            Ongkir belum termasuk dan dikonfirmasi penjual.
          </p>
          {adaMasalahStok ? (
            <p
              role="status"
              className="mt-3 flex h-11 w-full items-center justify-center rounded-sm border border-garis-kuat px-4 text-center text-sm text-tinta-lembut"
            >
              Perbaiki jumlah dulu
            </p>
          ) : (
            <Link
              href="/keranjang/bayar"
              className="mt-3 flex h-11 w-full items-center justify-center rounded-sm bg-aksen px-4 text-sm text-white"
            >
              Lanjut isi data
            </Link>
          )}
          <p
            className={`mt-2 text-xs leading-relaxed ${
              adaMasalahStok ? "text-peringatan" : "text-tinta-lembut"
            }`}
          >
            {adaMasalahStok
              ? "Ada jumlah yang melebihi stok. Kurangi atau hapus barang tersebut."
              : "Keranjang tersimpan di browser ini. Nomor HP diminta di langkah berikutnya."}
          </p>
        </div>
      </div>
    </div>
  );
}
