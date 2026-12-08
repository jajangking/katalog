"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { PratinjauFoto } from "@/components/pratinjau-foto";
import {
  KERANJANG_KOSONG,
  bacaSesi,
  keranjangSnapshot,
  langgananPenyimpanan,
  simpanKeranjang,
} from "@/lib/penyimpanan";
import type { Produk } from "@/lib/produk";
import { formatRupiah } from "@/lib/produk";

const SEMUA_KATEGORI = "Semua";

type Urutan = "nama" | "harga-naik" | "harga-turun";

const opsiUrutan: { nilai: Urutan; label: string }[] = [
  { nilai: "nama", label: "Nama A–Z" },
  { nilai: "harga-naik", label: "Harga terendah" },
  { nilai: "harga-turun", label: "Harga tertinggi" },
];

export function KatalogEksplorasi({ produk }: { produk: Produk[] }) {
  const kategori = useMemo(
    () => [SEMUA_KATEGORI, ...new Set(produk.map((item) => item.kategori))],
    [produk],
  );
  const hargaTertinggi = useMemo(
    () => Math.max(100000, ...produk.map((item) => item.harga)),
    [produk],
  );

  const [kataKunci, setKataKunci] = useState("");
  const [kategoriAktif, setKategoriAktif] = useState(SEMUA_KATEGORI);
  const [hargaMaksimum, setHargaMaksimum] = useState(hargaTertinggi);
  const [urutan, setUrutan] = useState<Urutan>("nama");
  const [filterTerbuka, setFilterTerbuka] = useState(false);
  const [kolom, setKolom] = useState<1 | 2>(2);
  const [catatan, setCatatan] = useState("");
  const [detail, setDetail] = useState<Produk | null>(null);
  const [fotoAktif, setFotoAktif] = useState(0);
  const [pratinjau, setPratinjau] = useState<{
    nama: string;
    foto: string[];
    indeks: number;
  } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const sesi = useSyncExternalStore(langgananPenyimpanan, bacaSesi, () => null);
  const keranjang = useSyncExternalStore(
    langgananPenyimpanan,
    () => keranjangSnapshot(sesi),
    () => KERANJANG_KOSONG,
  );

  const hasil = useMemo(() => {
    const kunci = kataKunci.trim().toLowerCase();
    const cocok = produk.filter((item) => {
      const teks = `${item.nama} ${item.keterangan}`.toLowerCase();
      return (
        (kunci === "" || teks.includes(kunci)) &&
        (kategoriAktif === SEMUA_KATEGORI || item.kategori === kategoriAktif) &&
        item.harga <= hargaMaksimum
      );
    });

    return cocok.sort((a, b) => {
      if (urutan === "harga-naik") return a.harga - b.harga;
      if (urutan === "harga-turun") return b.harga - a.harga;
      return a.nama.localeCompare(b.nama, "id");
    });
  }, [produk, kataKunci, kategoriAktif, hargaMaksimum, urutan]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (detail && !pratinjau) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [detail, pratinjau]);

  const detailTerbuka = detail !== null;

  useEffect(() => {
    if (!detailTerbuka) return;

    const sebelumnya = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = sebelumnya;
    };
  }, [detailTerbuka]);

  const filterAktif =
    kataKunci.trim() !== "" ||
    kategoriAktif !== SEMUA_KATEGORI ||
    hargaMaksimum < hargaTertinggi;

  const jumlahFilter =
    (kategoriAktif !== SEMUA_KATEGORI ? 1 : 0) +
    (hargaMaksimum < hargaTertinggi ? 1 : 0);

  function aturUlangFilter() {
    setKataKunci("");
    setKategoriAktif(SEMUA_KATEGORI);
    setHargaMaksimum(hargaTertinggi);
    setUrutan("nama");
  }

  const totalItem = useMemo(
    () => Object.values(keranjang).reduce((total, jumlah) => total + jumlah, 0),
    [keranjang],
  );
  const totalHarga = useMemo(
    () =>
      produk.reduce(
        (total, item) => total + item.harga * (keranjang[item.id] ?? 0),
        0,
      ),
    [produk, keranjang],
  );
  const jumlahDetail = detail ? (keranjang[detail.id] ?? 0) : 0;

  function bukaDetail(item: Produk) {
    setDetail(item);
    setFotoAktif(0);
    setCatatan("");
    setPratinjau(null);
  }

  function tutupDetail() {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    setDetail(null);
  }

  function bukaPratinjau(item: Produk, indeks: number) {
    setPratinjau({ nama: item.nama, foto: item.foto, indeks });
  }

  function tutupPratinjau() {
    setPratinjau(null);
  }

  function masukkanKeranjang(item: Produk) {
    const sekarang = keranjangSnapshot(sesi);
    const jumlahSekarang = sekarang[item.id] ?? 0;

    if (item.stok <= 0) {
      setCatatan(`${item.nama} sedang habis.`);
      return;
    }

    if (jumlahSekarang >= item.stok) {
      setCatatan(`Jumlah ${item.nama} sudah maksimum (stok ${item.stok}).`);
      return;
    }

    simpanKeranjang(sesi, {
      ...sekarang,
      [item.id]: jumlahSekarang + 1,
    });
    setCatatan(`${item.nama} masuk keranjang.`);
  }

  function kosongkanKeranjang() {
    simpanKeranjang(sesi, {});
    setCatatan("");
  }

  return (
    <div className="mt-6 sm:mt-8">
      <div className="flex gap-2">
        <label htmlFor="pencarian" className="sr-only">
          Cari barang
        </label>
        <input
          id="pencarian"
          type="search"
          value={kataKunci}
          onChange={(event) => setKataKunci(event.target.value)}
          placeholder="Cari nama atau keterangan barang"
          autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-sm border border-garis-kuat bg-permukaan px-3 text-base text-tinta placeholder:text-tinta-lembut/70"
        />
        <button
          type="button"
          aria-expanded={filterTerbuka}
          aria-controls="panel-filter"
          onClick={() => setFilterTerbuka((terbuka) => !terbuka)}
          className="h-11 shrink-0 rounded-sm border border-garis-kuat bg-permukaan px-4 text-sm text-tinta hover:border-aksen"
        >
          Filter{jumlahFilter > 0 ? ` (${jumlahFilter})` : ""}
        </button>
      </div>

      {filterTerbuka ? (
        <div
          id="panel-filter"
          className="mt-2 grid gap-4 border border-garis bg-permukaan p-3 sm:grid-cols-2 sm:items-end lg:grid-cols-[10rem_9rem_minmax(0,1fr)]"
        >
          <div>
            <label
              htmlFor="kategori"
              className="block text-xs text-tinta-lembut"
            >
              Kategori
            </label>
            <select
              id="kategori"
              value={kategoriAktif}
              onChange={(event) => setKategoriAktif(event.target.value)}
              className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-2 text-sm text-tinta"
            >
              {kategori.map((nama) => (
                <option key={nama} value={nama}>
                  {nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="kolom" className="block text-xs text-tinta-lembut">
              Jumlah kolom
            </label>
            <select
              id="kolom"
              value={kolom}
              onChange={(event) =>
                setKolom(Number(event.target.value) as 1 | 2)
              }
              className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-2 text-sm text-tinta"
            >
              <option value={1}>1 kolom</option>
              <option value={2}>2 kolom</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-baseline justify-between gap-3">
              <label
                htmlFor="harga-maksimum"
                className="text-xs text-tinta-lembut"
              >
                Harga maksimum
              </label>
              <output
                htmlFor="harga-maksimum"
                className="font-mono text-xs tabular-nums text-tinta"
              >
                {formatRupiah(hargaMaksimum)}
              </output>
            </div>
            <input
              id="harga-maksimum"
              type="range"
              min={0}
              max={hargaTertinggi}
              step={25000}
              value={hargaMaksimum}
              onChange={(event) => setHargaMaksimum(Number(event.target.value))}
              aria-valuetext={`Maksimum ${formatRupiah(hargaMaksimum)}`}
              className="h-11 w-full accent-aksen"
            />
          </div>
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <p
          aria-live="polite"
          className="mr-auto font-mono text-sm tabular-nums text-tinta-lembut"
        >
          {hasil.length === produk.length
            ? `${produk.length} barang`
            : `${hasil.length} dari ${produk.length} barang`}
        </p>

        <label htmlFor="urutan" className="sr-only">
          Urutkan
        </label>
        <select
          id="urutan"
          value={urutan}
          onChange={(event) => setUrutan(event.target.value as Urutan)}
          className="h-11 rounded-sm border border-garis-kuat bg-permukaan px-2 text-sm text-tinta"
        >
          {opsiUrutan.map((opsi) => (
            <option key={opsi.nilai} value={opsi.nilai}>
              {opsi.label}
            </option>
          ))}
        </select>
        {filterAktif ? (
          <button
            type="button"
            onClick={aturUlangFilter}
            className="h-11 px-2 text-sm text-tinta underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
          >
            Atur ulang
          </button>
        ) : null}
      </div>

      {totalItem > 0 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-garis bg-aksen-lembut px-3 py-2">
          <p className="text-sm tabular-nums text-tinta">
            {totalItem} barang di keranjang · {formatRupiah(totalHarga)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={kosongkanKeranjang}
              className="h-11 px-2 text-sm text-tinta underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
            >
              Kosongkan
            </button>
            <Link
              href="/keranjang"
              className="flex h-11 items-center justify-center rounded-sm bg-aksen px-3 text-sm text-white"
            >
              Buka keranjang
            </Link>
          </div>
        </div>
      ) : null}

      {!detail && catatan ? (
        <p role="status" className="mt-2 text-sm text-tinta-lembut">
          {catatan}
        </p>
      ) : null}

      {hasil.length === 0 ? (
        <div className="mt-4 rounded-sm border border-dashed border-garis-kuat px-4 py-12 text-center">
          <p className="text-base text-tinta">Tidak ada barang yang cocok.</p>
          <p className="mt-1 text-sm text-tinta-lembut">
            Longgarkan kata kunci atau naikkan harga maksimum.
          </p>
          <button
            type="button"
            onClick={aturUlangFilter}
            className="mt-4 h-11 rounded-sm border border-aksen bg-aksen px-4 text-sm text-white"
          >
            Tampilkan semua barang
          </button>
        </div>
      ) : (
        <ul
          className={`mt-4 grid gap-3 ${
            kolom === 1 ? "grid-cols-1" : "grid-cols-2"
          }`}
        >
          {hasil.map((item) => (
            <li key={item.id}>
              <article className="group relative flex h-full flex-col overflow-hidden rounded-sm border border-garis bg-permukaan transition-colors hover:border-garis-kuat focus-within:border-aksen">
                <button
                  type="button"
                  onClick={() => bukaDetail(item)}
                  aria-label={`Lihat detail ${item.nama}`}
                  className="absolute inset-0 z-10 rounded-sm"
                />
                {/* eslint-disable-next-line @next/next/no-img-element -- gambar tersimpan sebagai data URI base64 */}
                <img
                  src={item.foto[0]}
                  alt={`Foto ${item.nama}`}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full border-b border-garis object-cover"
                />
                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-aksen">
                    {item.kategori}
                  </p>
                  <h2 className="mt-2 break-words text-sm font-semibold leading-snug text-tinta sm:text-base">
                    {item.nama}
                  </h2>
                  <div className="mt-2 flex items-baseline justify-between gap-3">
                    <span className="text-sm font-semibold tabular-nums text-tinta">
                      {formatRupiah(item.harga)}
                    </span>
                    <span
                      className={`text-xs tabular-nums ${
                        item.stok === 0 ? "text-peringatan" : "text-tinta-lembut"
                      }`}
                    >
                      {item.stok === 0 ? "Stok habis" : `Stok ${item.stok}`}
                    </span>
                  </div>
                  {(item.terjual ?? 0) > 0 ? (
                    <p className="mt-1 text-xs tabular-nums text-tinta-lembut">
                      Terjual {item.terjual}
                    </p>
                  ) : null}
                  <div className="mt-auto flex items-center justify-between border-t border-garis pt-2 text-sm text-tinta">
                    <span>Lihat detail</span>
                    <span aria-hidden className="text-tinta-lembut">
                      +
                    </span>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        onClose={() => {
          if (!pratinjau) setDetail(null);
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;

          const kotak = event.currentTarget.getBoundingClientRect();
          const diLuar =
            event.clientX < kotak.left ||
            event.clientX > kotak.right ||
            event.clientY < kotak.top ||
            event.clientY > kotak.bottom;
          if (diLuar) tutupDetail();
        }}
        aria-labelledby="detail-nama"
        className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto rounded-sm border border-garis bg-permukaan p-0 text-tinta backdrop:bg-tinta/50"
      >
        {detail ? (
          <div className="relative">
            <button
              type="button"
              onClick={tutupDetail}
              aria-label="Tutup detail"
              className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-sm border border-garis bg-permukaan text-xl leading-none text-tinta hover:border-aksen"
            >
              ×
            </button>

            <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
              <div>
                <button
                  type="button"
                  onClick={() => bukaPratinjau(detail, fotoAktif)}
                  aria-label={`Perbesar foto ${detail.nama}`}
                  className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-sm border border-garis bg-tinta/5"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- gambar tersimpan sebagai data URI base64 */}
                  <img
                    src={detail.foto[fotoAktif]}
                    alt={`Foto ${detail.nama} ${fotoAktif + 1}`}
                    className="max-h-full w-auto max-w-full object-contain"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-tinta/70 px-2 py-1 text-center text-xs text-white">
                    Perbesar foto
                  </span>
                </button>
                <div className="mt-2 flex flex-wrap gap-2">
                  {detail.foto.map((src, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setFotoAktif(index)}
                      aria-pressed={index === fotoAktif}
                      aria-label={`Lihat foto ${index + 1}`}
                      className={`h-16 w-20 overflow-hidden rounded-sm border ${
                        index === fotoAktif
                          ? "border-aksen"
                          : "border-garis hover:border-garis-kuat"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- gambar tersimpan sebagai data URI base64 */}
                      <img
                        src={src}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-aksen">
                  {detail.kategori} · {detail.kode}
                </p>
                <h2
                  id="detail-nama"
                  className="mt-2 break-words text-xl font-semibold leading-snug sm:text-2xl"
                >
                  {detail.nama}
                </h2>
                <p className="mt-2 text-lg font-semibold tabular-nums">
                  {formatRupiah(detail.harga)}
                </p>
                <p
                  className={`mt-1 text-sm ${
                    detail.stok === 0
                      ? "text-peringatan"
                      : "text-tinta-lembut"
                  }`}
                >
                  {detail.stok === 0 ? "Stok habis" : `Stok ${detail.stok}`}
                </p>
                {(detail.terjual ?? 0) > 0 ? (
                  <p className="mt-1 text-xs tabular-nums text-tinta-lembut">
                    Terjual {detail.terjual}
                  </p>
                ) : null}
                <p className="mt-3 text-sm leading-relaxed text-tinta-lembut">
                  {detail.keterangan}
                </p>

                <dl className="mt-4 border-t border-garis">
                  {detail.spesifikasi.map((baris) => (
                    <div
                      key={baris.label}
                      className="flex justify-between gap-4 border-b border-garis py-2 text-sm"
                    >
                      <dt className="text-tinta-lembut">{baris.label}</dt>
                      <dd className="text-right tabular-nums text-tinta">
                        {baris.nilai}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-4 grid gap-2">
                  <p className="text-xs text-tinta-lembut">
                    {detail.stok === 0
                      ? "Stok habis."
                      : `Di keranjang: ${jumlahDetail} dari ${detail.stok}.`}
                  </p>
                  <button
                    type="button"
                    disabled={
                      detail.stok === 0 || jumlahDetail >= detail.stok
                    }
                    onClick={() => masukkanKeranjang(detail)}
                    className="h-11 rounded-sm border border-aksen px-3 text-sm text-aksen disabled:cursor-not-allowed disabled:border-garis-kuat disabled:text-tinta-lembut"
                  >
                    {detail.stok === 0
                      ? "Stok habis"
                      : jumlahDetail >= detail.stok
                        ? "Jumlah maksimum di keranjang"
                        : "Masukkan keranjang"}
                  </button>
                  {detail.stok === 0 ? (
                    <span
                      aria-disabled="true"
                      className="flex h-11 items-center justify-center rounded-sm bg-garis-kuat px-3 text-sm text-tinta-lembut"
                    >
                      Beli langsung
                    </span>
                  ) : (
                    <Link
                      href={`/order/${detail.id}`}
                      onClick={tutupDetail}
                      className="flex h-11 items-center justify-center rounded-sm bg-aksen px-3 text-sm text-white"
                    >
                      Beli langsung
                    </Link>
                  )}
                </div>

                {catatan ? (
                  <p role="status" className="mt-3 text-sm text-tinta-lembut">
                    {catatan}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </dialog>

      <PratinjauFoto
        terbuka={pratinjau !== null}
        nama={pratinjau?.nama ?? ""}
        foto={pratinjau?.foto ?? []}
        indeks={pratinjau?.indeks ?? 0}
        onIndeks={(indeks) =>
          setPratinjau((lama) => (lama ? { ...lama, indeks } : lama))
        }
        onTutup={tutupPratinjau}
      />
    </div>
  );
}
