"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
} from "react";
import type { FormEvent } from "react";
import type { PesananServer } from "@/lib/pesanan";
import { labelMetode, labelStatus, warnaStatus } from "@/lib/pesanan";
import { formatRupiah } from "@/lib/produk";
import {
  bacaSesi,
  hapusSesi,
  langgananPenyimpanan,
  simpanSesi,
} from "@/lib/penyimpanan";
import { normalisasiTelepon, teleponValid } from "@/lib/telepon";
import { tautanWhatsapp } from "@/lib/toko";

function formatTanggal(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

async function ambilRiwayat(telepon: string): Promise<PesananServer[]> {
  const respons = await fetch(
    `/api/pesanan?telepon=${encodeURIComponent(telepon)}`,
    { cache: "no-store" },
  );
  const data = (await respons.json().catch(() => ({}))) as {
    pesan?: string;
    daftar?: PesananServer[];
  };

  if (!respons.ok) {
    throw new Error(data.pesan || "Pesanan gagal dimuat.");
  }

  return data.daftar ?? [];
}

function pesanGalat(error: unknown) {
  return error instanceof Error ? error.message : "Pesanan gagal dimuat.";
}

const selaluSiap = () => true;
const belumSiap = () => false;

export function DaftarPesanan() {
  const idDasar = useId();
  const [nomor, setNomor] = useState("");
  const [galatNomor, setGalatNomor] = useState("");

  const sesi = useSyncExternalStore(langgananPenyimpanan, bacaSesi, () => null);
  const siap = useSyncExternalStore(
    langgananPenyimpanan,
    selaluSiap,
    belumSiap,
  );

  function buka(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!teleponValid(nomor)) {
      setGalatNomor("Gunakan nomor Indonesia, misalnya 081234567890.");
      return;
    }

    setGalatNomor("");
    simpanSesi(normalisasiTelepon(nomor));
  }

  function keluar() {
    hapusSesi();
    setNomor("");
    setGalatNomor("");
  }

  if (!siap) {
    return (
      <p className="mt-6 text-sm text-tinta-lembut">Memuat sesi…</p>
    );
  }

  if (!sesi) {
    return (
      <form noValidate onSubmit={buka} className="mt-6 max-w-md">
        <label
          htmlFor={`${idDasar}-nomor`}
          className="block text-sm text-tinta"
        >
          Nomor HP
        </label>
        <input
          id={`${idDasar}-nomor`}
          type="tel"
          inputMode="tel"
          value={nomor}
          onChange={(event) => setNomor(event.target.value)}
          placeholder="081234567890"
          autoComplete="tel"
          aria-invalid={Boolean(galatNomor)}
          aria-describedby={
            galatNomor ? `${idDasar}-nomor-error` : undefined
          }
          className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 text-base text-tinta placeholder:text-tinta-lembut/70"
        />
        {galatNomor ? (
          <p
            id={`${idDasar}-nomor-error`}
            className="mt-1 text-sm text-peringatan"
          >
            {galatNomor}
          </p>
        ) : null}

        <button
          type="submit"
          className="mt-3 h-11 w-full rounded-sm bg-aksen px-4 text-sm text-white"
        >
          Lihat pesanan
        </button>
        <p className="mt-2 text-xs leading-relaxed text-tinta-lembut">
          Riwayat diambil dari server berdasarkan nomor HP. Belum ada
          verifikasi nomor.
        </p>
      </form>
    );
  }

  return <RiwayatPesanan key={sesi} telepon={sesi} onKeluar={keluar} />;
}

function RiwayatPesanan({
  telepon,
  onKeluar,
}: {
  telepon: string;
  onKeluar: () => void;
}) {
  const [daftar, setDaftar] = useState<PesananServer[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    let aktif = true;

    ambilRiwayat(telepon)
      .then((hasil) => {
        if (aktif) setDaftar(hasil);
      })
      .catch((error) => {
        if (aktif) setGalat(pesanGalat(error));
      })
      .finally(() => {
        if (aktif) setMemuat(false);
      });

    return () => {
      aktif = false;
    };
  }, [telepon]);

  const muatUlang = useCallback(async () => {
    setMemuat(true);
    setGalat("");
    try {
      setDaftar(await ambilRiwayat(telepon));
    } catch (error) {
      setGalat(pesanGalat(error));
    } finally {
      setMemuat(false);
    }
  }, [telepon]);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-garis pb-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-aksen">
            Sesi aktif
          </p>
          <p className="mt-1 text-sm text-tinta">
            {daftar[0]?.nama || "Pelanggan"} ·{" "}
            <span className="tabular-nums">{telepon}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void muatUlang()}
            disabled={memuat}
            className="text-sm text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:text-tinta hover:decoration-aksen disabled:cursor-not-allowed"
          >
            {memuat ? "Memuat…" : "Muat ulang"}
          </button>
          <button
            type="button"
            onClick={onKeluar}
            className="text-sm text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:text-tinta hover:decoration-aksen"
          >
            Keluar
          </button>
        </div>
      </div>

      {galat ? (
        <div className="mt-4 rounded-sm border border-garis bg-permukaan p-4">
          <p role="alert" className="text-sm text-peringatan">
            {galat}
          </p>
          <button
            type="button"
            onClick={() => void muatUlang()}
            disabled={memuat}
            className="mt-2 h-11 rounded-sm border border-garis-kuat px-3 text-sm text-tinta hover:border-aksen disabled:cursor-not-allowed disabled:text-tinta-lembut"
          >
            {memuat ? "Memuat…" : "Coba lagi"}
          </button>
        </div>
      ) : memuat && daftar.length === 0 ? (
        <p className="mt-4 text-sm text-tinta-lembut">Memuat pesanan…</p>
      ) : daftar.length === 0 ? (
        <div className="mt-4 rounded-sm border border-garis bg-permukaan p-4">
          <p className="text-sm text-tinta">
            Belum ada pesanan untuk nomor ini.
          </p>
          <Link
            href="/"
            className="mt-2 inline-block text-sm text-aksen underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
          >
            Kembali ke katalog
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-4 text-sm text-tinta-lembut">
            {daftar.length} pesanan tercatat.
          </p>
          <ul className="mt-2 space-y-3">
            {daftar.map((pesanan) => (
              <li key={pesanan.kode}>
                <article className="rounded-sm border border-garis bg-permukaan p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-tinta">
                        {pesanan.kode}
                      </p>
                      <p className="mt-1 text-xs text-tinta-lembut">
                        {formatTanggal(pesanan.dibuatPada)}
                      </p>
                    </div>
                    <span
                      className={`rounded-sm border px-2 py-1 text-xs ${warnaStatus[pesanan.status]}`}
                    >
                      {labelStatus[pesanan.status]}
                    </span>
                  </div>

                  <ul className="mt-3 space-y-1 text-sm">
                    {pesanan.barang.map((barang) => (
                      <li
                        key={`${pesanan.kode}-${barang.id}`}
                        className="flex justify-between gap-3"
                      >
                        <span className="text-tinta">
                          {barang.nama} × {barang.jumlah}
                        </span>
                        <span className="tabular-nums text-tinta">
                          {formatRupiah(barang.harga * barang.jumlah)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 flex justify-between gap-3 border-t border-garis pt-2 text-sm font-semibold">
                    <span className="text-tinta">Total</span>
                    <span className="tabular-nums text-tinta">
                      {formatRupiah(pesanan.total)}
                    </span>
                  </div>

                  <dl className="mt-3 space-y-1 text-xs text-tinta-lembut">
                    <div className="flex justify-between gap-3">
                      <dt>Pembayaran</dt>
                      <dd className="text-right text-tinta">
                        {labelMetode[pesanan.metode]}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Lokasi</dt>
                      <dd className="text-right text-tinta">
                        {pesanan.lokasi || "Tidak diisi"}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    {pesanan.metode === "qris" &&
                    pesanan.status !== "dibatalkan" &&
                    pesanan.status !== "selesai" ? (
                      <Link
                        href={`/qris/${Math.round(pesanan.total)}`}
                        className="text-sm text-aksen underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
                      >
                        Buka QRIS
                      </Link>
                    ) : null}
                    <a
                      href={tautanWhatsapp(
                        `Halo, saya ingin menanyakan status pesanan ${pesanan.kode} atas nama ${pesanan.nama}.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-aksen underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
                    >
                      Tanyakan status via WhatsApp
                    </a>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-6 rounded-sm border border-garis bg-permukaan p-4 text-sm leading-relaxed text-tinta-lembut">
        <p>
          Riwayat diambil dari server dan dibuka dengan nomor HP, tanpa
          verifikasi. Jangan bagikan nomor dan kode pesanan Anda.
        </p>
        <p className="mt-2">
          Status diperbarui penjual. Tekan muat ulang untuk melihat perubahan
          terbaru.
        </p>
      </div>
    </div>
  );
}
