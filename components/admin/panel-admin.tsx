"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { FormEvent } from "react";
import { FormProduk } from "@/components/admin/form-produk";
import type { Produk } from "@/lib/produk";
import { formatRupiah } from "@/lib/produk";
import type { PesananServer, StatusPesanan } from "@/lib/pesanan";
import {
  labelAksiStatus,
  labelMetode,
  labelStatus,
  transisiStatus,
  warnaStatus,
} from "@/lib/pesanan";
import { tautanWhatsappNomor } from "@/lib/toko";

type Tab = "pesanan" | "barang";
type FilterStatus = StatusPesanan | "semua";
type FormAktif =
  | { mode: "baru" }
  | { mode: "ubah"; produk: Produk }
  | null;

type PratinjauFoto = {
  nama: string;
  foto: string[];
  indeks: number;
} | null;

class GalatPermintaan extends Error {
  status: number;

  constructor(pesan: string, status: number) {
    super(pesan);
    this.status = status;
  }
}

async function mintaJson<T>(url: string, opsi?: RequestInit): Promise<T> {
  const respons = await fetch(url, { cache: "no-store", ...opsi });
  const data = (await respons.json().catch(() => ({}))) as {
    pesan?: string;
  };

  if (!respons.ok) {
    throw new GalatPermintaan(
      data.pesan || "Permintaan gagal.",
      respons.status,
    );
  }

  return data as T;
}

const urutanStatus: StatusPesanan[] = [
  "menunggu",
  "diproses",
  "dikirim",
  "selesai",
  "dibatalkan",
];

const labelRingkas: Record<StatusPesanan, string> = {
  menunggu: "Menunggu",
  diproses: "Diproses",
  dikirim: "Dikirim",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

function formatTanggal(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function formatJam(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(iso));
}

export function PanelAdmin() {
  const router = useRouter();
  const idDasar = useId();

  const [tab, setTab] = useState<Tab>("pesanan");
  const [produk, setProduk] = useState<Produk[]>([]);
  const [pesanan, setPesanan] = useState<PesananServer[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState("");
  const [pesan, setPesan] = useState("");
  const [terakhir, setTerakhir] = useState("");
  const [aksi, setAksi] = useState("");
  const [form, setForm] = useState<FormAktif>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("semua");
  const [cari, setCari] = useState("");
  const [pratinjau, setPratinjau] = useState<PratinjauFoto>(null);
  const dialogFotoRef = useRef<HTMLDialogElement>(null);

  const tanganiGalat = useCallback(
    (error: unknown) => {
      if (error instanceof GalatPermintaan && error.status === 401) {
        router.replace("/admin/masuk");
        return;
      }
      setGalat(
        error instanceof Error ? error.message : "Terjadi kesalahan.",
      );
    },
    [router],
  );

  const ambilData = useCallback(async () => {
    const [dataProduk, dataPesanan] = await Promise.all([
      mintaJson<{ produk: Produk[] }>("/api/admin/produk"),
      mintaJson<{ daftar: PesananServer[] }>("/api/admin/pesanan"),
    ]);
    return { produk: dataProduk.produk, pesanan: dataPesanan.daftar };
  }, []);

  const terapkanData = useCallback(
    (data: { produk: Produk[]; pesanan: PesananServer[] }) => {
      setProduk(data.produk);
      setPesanan(data.pesanan);
      setTerakhir(new Date().toISOString());
    },
    [],
  );

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat("");
    try {
      terapkanData(await ambilData());
    } catch (error) {
      tanganiGalat(error);
    } finally {
      setMemuat(false);
    }
  }, [ambilData, terapkanData, tanganiGalat]);

  useEffect(() => {
    let aktif = true;

    ambilData()
      .then((data) => {
        if (aktif) terapkanData(data);
      })
      .catch((error) => {
        if (aktif) tanganiGalat(error);
      })
      .finally(() => {
        if (aktif) setMemuat(false);
      });

    return () => {
      aktif = false;
    };
  }, [ambilData, terapkanData, tanganiGalat]);

  useEffect(() => {
    const dialog = dialogFotoRef.current;
    if (!dialog) return;

    if (pratinjau && !dialog.open) {
      dialog.showModal();
    } else if (!pratinjau && dialog.open) {
      dialog.close();
    }
  }, [pratinjau]);

  const pratinjauTerbuka = pratinjau !== null;

  useEffect(() => {
    if (!pratinjauTerbuka) return;

    const sebelumnya = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = sebelumnya;
    };
  }, [pratinjauTerbuka]);

  const hitung = useMemo(() => {
    const hasil: Record<StatusPesanan, number> = {
      menunggu: 0,
      diproses: 0,
      dikirim: 0,
      selesai: 0,
      dibatalkan: 0,
    };
    for (const item of pesanan) hasil[item.status] += 1;
    return hasil;
  }, [pesanan]);

  const pesananTampil = useMemo(() => {
    const kunci = cari.trim().toLowerCase();
    return pesanan.filter((item) => {
      if (filterStatus !== "semua" && item.status !== filterStatus) {
        return false;
      }
      if (!kunci) return true;
      const teks = [
        item.kode,
        item.nama,
        item.telepon,
        item.lokasi,
        ...item.barang.map((barang) => barang.nama),
      ]
        .join(" ")
        .toLowerCase();
      return teks.includes(kunci);
    });
  }, [pesanan, filterStatus, cari]);

  async function keluar() {
    try {
      await mintaJson("/api/admin/keluar", { method: "POST" });
    } catch {
      // Tetap arahkan ke halaman masuk walau permintaan gagal.
    }
    router.replace("/admin/masuk");
  }

  async function ubahStatus(kode: string, status: StatusPesanan) {
    if (
      status === "dibatalkan" &&
      !window.confirm(
        `Batalkan pesanan ${kode}? Stok yang terkunci akan dikembalikan.`,
      )
    ) {
      return;
    }

    setAksi(kode);
    setGalat("");
    setPesan("");
    try {
      await mintaJson(`/api/admin/pesanan/${encodeURIComponent(kode)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      await muat();
      setPesan(`Status ${kode} diubah menjadi ${labelStatus[status]}.`);
    } catch (error) {
      tanganiGalat(error);
    } finally {
      setAksi("");
    }
  }

  async function simpanStok(
    event: FormEvent<HTMLFormElement>,
    id: string,
  ) {
    event.preventDefault();
    const nilai = new FormData(event.currentTarget).get("stok");
    const stok = Number(nilai);

    if (!Number.isSafeInteger(stok) || stok < 0) {
      setGalat("Stok harus bilangan bulat 0 atau lebih.");
      return;
    }

    setAksi(id);
    setGalat("");
    setPesan("");
    try {
      await mintaJson(`/api/admin/produk/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stok }),
      });
      await muat();
      setPesan("Stok diperbarui.");
    } catch (error) {
      tanganiGalat(error);
    } finally {
      setAksi("");
    }
  }

  async function bukaUbah(id: string) {
    setAksi(id);
    setGalat("");
    setPesan("");
    try {
      const data = await mintaJson<{ produk: Produk }>(
        `/api/admin/produk/${encodeURIComponent(id)}`,
      );
      setForm({ mode: "ubah", produk: data.produk });
      setTab("barang");
    } catch (error) {
      tanganiGalat(error);
    } finally {
      setAksi("");
    }
  }

  async function hapusBarang(item: Produk) {
    if (
      !window.confirm(
        `Hapus ${item.nama}? Riwayat pesanan lama tetap menyimpan nama dan harga saat dibeli.`,
      )
    ) {
      return;
    }

    setAksi(item.id);
    setGalat("");
    setPesan("");
    try {
      await mintaJson(`/api/admin/produk/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      await muat();
      setPesan(`${item.nama} dihapus.`);
    } catch (error) {
      tanganiGalat(error);
    } finally {
      setAksi("");
    }
  }

  async function muatContoh() {
    if (
      !window.confirm(
        "Muat 12 barang contoh? Barang contoh bisa diedit atau dihapus setelahnya.",
      )
    ) {
      return;
    }

    setAksi("seed");
    setGalat("");
    setPesan("");
    try {
      const data = await mintaJson<{ pesan?: string }>("/api/admin/seed", {
        method: "POST",
      });
      await muat();
      setPesan(data.pesan || "Barang contoh dimuat.");
    } catch (error) {
      tanganiGalat(error);
    } finally {
      setAksi("");
    }
  }

  function selesaiForm() {
    const mode = form?.mode;
    setForm(null);
    setPesan(
      mode === "baru" ? "Barang ditambahkan." : "Barang diperbarui.",
    );
    void muat();
  }

  function tutupPratinjau() {
    const dialog = dialogFotoRef.current;
    if (dialog?.open) dialog.close();
    setPratinjau(null);
  }

  function geserFoto(arah: 1 | -1) {
    setPratinjau((lama) => {
      if (!lama || lama.foto.length < 2) return lama;
      return {
        ...lama,
        indeks:
          (lama.indeks + arah + lama.foto.length) % lama.foto.length,
      };
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-tinta sm:text-3xl">
            Panel admin
          </h1>
          <p className="mt-1 text-sm text-tinta-lembut">
            Kelola pesanan, stok, dan barang. Perubahan langsung tersimpan di
            database.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void muat()}
            disabled={memuat}
            className="h-11 rounded-sm border border-garis-kuat px-3 text-sm text-tinta hover:border-aksen disabled:cursor-not-allowed disabled:text-tinta-lembut"
          >
            {memuat ? "Memuat…" : "Muat ulang"}
          </button>
          <button
            type="button"
            onClick={() => void keluar()}
            className="h-11 rounded-sm border border-garis-kuat px-3 text-sm text-tinta hover:border-aksen"
          >
            Keluar
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-garis pb-3">
        <button
          type="button"
          onClick={() => setTab("pesanan")}
          aria-pressed={tab === "pesanan"}
          className={`h-11 rounded-sm border px-3 text-sm ${
            tab === "pesanan"
              ? "border-aksen bg-aksen text-white"
              : "border-garis-kuat text-tinta hover:border-aksen"
          }`}
        >
          Pesanan ({pesanan.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("barang")}
          aria-pressed={tab === "barang"}
          className={`h-11 rounded-sm border px-3 text-sm ${
            tab === "barang"
              ? "border-aksen bg-aksen text-white"
              : "border-garis-kuat text-tinta hover:border-aksen"
          }`}
        >
          Barang ({produk.length})
        </button>
        <Link
          href="/"
          className="ml-auto text-sm text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:text-tinta hover:decoration-aksen"
        >
          Lihat katalog
        </Link>
      </div>

      {terakhir ? (
        <p className="mt-2 text-xs tabular-nums text-tinta-lembut">
          Terakhir dimuat {formatJam(terakhir)}.
        </p>
      ) : null}

      {pesan ? (
        <p
          role="status"
          className="mt-3 rounded-sm border border-garis bg-aksen-lembut p-3 text-sm text-tinta"
        >
          {pesan}
        </p>
      ) : null}

      {galat ? (
        <div
          role="alert"
          className="mt-3 rounded-sm border border-garis bg-permukaan p-3 text-sm text-peringatan"
        >
          <p>{galat}</p>
          <button
            type="button"
            onClick={() => void muat()}
            className="mt-2 h-11 rounded-sm border border-garis-kuat px-3 text-sm text-tinta hover:border-aksen"
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      {memuat && produk.length === 0 && pesanan.length === 0 ? (
        <p className="mt-6 text-sm text-tinta-lembut">Memuat data…</p>
      ) : null}

      {tab === "pesanan" ? (
        <section className="mt-5">
          <div className="flex flex-wrap gap-2">
            {urutanStatus.map((status) => (
              <span
                key={status}
                className={`rounded-sm border px-2 py-1 text-xs tabular-nums ${warnaStatus[status]}`}
              >
                {labelRingkas[status]}: {hitung[status]}
              </span>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <label htmlFor={`${idDasar}-cari`} className="sr-only">
              Cari pesanan
            </label>
            <input
              id={`${idDasar}-cari`}
              type="search"
              value={cari}
              onChange={(event) => setCari(event.target.value)}
              placeholder="Cari kode, nama, atau nomor HP"
              className="h-11 min-w-0 flex-1 rounded-sm border border-garis-kuat bg-permukaan px-3 text-base text-tinta placeholder:text-tinta-lembut/70"
            />
            <label htmlFor={`${idDasar}-status`} className="sr-only">
              Filter status
            </label>
            <select
              id={`${idDasar}-status`}
              value={filterStatus}
              onChange={(event) =>
                setFilterStatus(event.target.value as FilterStatus)
              }
              className="h-11 rounded-sm border border-garis-kuat bg-permukaan px-2 text-sm text-tinta"
            >
              <option value="semua">Semua status</option>
              {urutanStatus.map((status) => (
                <option key={status} value={status}>
                  {labelRingkas[status]}
                </option>
              ))}
            </select>
          </div>

          <p className="mt-2 text-xs text-tinta-lembut">
            Menampilkan maksimal 300 pesanan terbaru.
          </p>

          {pesananTampil.length === 0 ? (
            <div className="mt-4 rounded-sm border border-dashed border-garis-kuat px-4 py-10 text-center">
              <p className="text-base text-tinta">
                {pesanan.length === 0
                  ? "Belum ada pesanan."
                  : "Tidak ada pesanan yang cocok."}
              </p>
              <p className="mt-1 text-sm text-tinta-lembut">
                {pesanan.length === 0
                  ? "Pesanan baru akan muncul di sini setelah pembeli mengisi data."
                  : "Ubah kata kunci atau filter status."}
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {pesananTampil.map((item) => {
                const berikut = transisiStatus[item.status];
                return (
                  <li key={item.kode}>
                    <article className="rounded-sm border border-garis bg-permukaan p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs text-tinta">
                            {item.kode}
                          </p>
                          <p className="mt-1 text-xs text-tinta-lembut">
                            {formatTanggal(item.dibuatPada)}
                          </p>
                        </div>
                        <span
                          className={`rounded-sm border px-2 py-1 text-xs ${warnaStatus[item.status]}`}
                        >
                          {labelStatus[item.status]}
                        </span>
                      </div>

                      <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                        <div className="flex justify-between gap-3 sm:block">
                          <dt className="text-tinta-lembut">Nama</dt>
                          <dd className="text-right text-tinta sm:text-left">
                            {item.nama}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3 sm:block">
                          <dt className="text-tinta-lembut">Nomor HP</dt>
                          <dd className="text-right sm:text-left">
                            <a
                              href={tautanWhatsappNomor(
                                item.telepon,
                                `Halo ${item.nama}, saya penjual. Saya ingin menindaklanjuti pesanan ${item.kode}.`,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="tabular-nums text-aksen underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
                            >
                              {item.telepon}
                            </a>
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3 sm:col-span-2 sm:block">
                          <dt className="text-tinta-lembut">Lokasi</dt>
                          <dd className="text-right text-tinta sm:text-left">
                            {item.lokasi || "Tidak diisi"}
                          </dd>
                        </div>
                      </dl>

                      <ul className="mt-3 space-y-1 border-t border-garis pt-3 text-sm">
                        {item.barang.map((barang) => (
                          <li
                            key={`${item.kode}-${barang.id}`}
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

                      <div className="mt-2 flex justify-between gap-3 border-t border-garis pt-2 text-sm font-semibold">
                        <span className="text-tinta">Total</span>
                        <span className="tabular-nums text-tinta">
                          {formatRupiah(item.total)}
                        </span>
                      </div>

                      <dl className="mt-3 space-y-1 text-xs text-tinta-lembut">
                        <div className="flex justify-between gap-3">
                          <dt>Pembayaran</dt>
                          <dd className="text-right text-tinta">
                            {labelMetode[item.metode]}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>Stok</dt>
                          <dd className="text-right text-tinta">
                            {item.stokDikunci
                              ? item.stokDikembalikan
                                ? "Sudah dikembalikan"
                                : "Dikunci untuk pesanan ini"
                              : "Tidak dikunci (tanya dulu)"}
                          </dd>
                        </div>
                        {item.dibatalkanOleh ? (
                          <div className="flex justify-between gap-3">
                            <dt>Dibatalkan oleh</dt>
                            <dd className="text-right text-tinta">
                              {item.dibatalkanOleh}
                            </dd>
                          </div>
                        ) : null}
                      </dl>

                      {berikut.length === 0 ? (
                        <p className="mt-3 border-t border-garis pt-3 text-xs text-tinta-lembut">
                          Status akhir. Tidak ada tindakan berikutnya.
                        </p>
                      ) : (
                        <div className="mt-3 flex flex-wrap gap-2 border-t border-garis pt-3">
                          {berikut.map((status) => (
                            <button
                              key={status}
                              type="button"
                              disabled={aksi === item.kode}
                              onClick={() =>
                                void ubahStatus(item.kode, status)
                              }
                              className={`h-11 rounded-sm border px-3 text-sm disabled:cursor-not-allowed disabled:opacity-60 ${
                                status === "dibatalkan"
                                  ? "border-garis-kuat text-peringatan"
                                  : status === "selesai"
                                    ? "border-aksen bg-aksen text-white"
                                    : "border-aksen text-aksen"
                              }`}
                            >
                              {labelAksiStatus[status] ?? labelStatus[status]}
                            </button>
                          ))}
                        </div>
                      )}
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <section className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-tinta">
              {produk.length} barang di database.
            </p>
            <button
              type="button"
              onClick={() => setForm({ mode: "baru" })}
              className="h-11 rounded-sm bg-aksen px-4 text-sm text-white"
            >
              Tambah barang
            </button>
          </div>

          {form ? (
            <FormProduk
              key={form.mode === "ubah" ? form.produk.id : "baru"}
              produk={form.mode === "ubah" ? form.produk : undefined}
              onSelesai={selesaiForm}
              onBatal={() => setForm(null)}
            />
          ) : null}

          {produk.length === 0 && !memuat ? (
            <div className="mt-4 rounded-sm border border-dashed border-garis-kuat px-4 py-10 text-center">
              <p className="text-base text-tinta">
                Belum ada barang di database.
              </p>
              <p className="mt-1 text-sm text-tinta-lembut">
                Tambahkan barang pertama, atau muat 12 barang contoh untuk
                mencoba.
              </p>
              <button
                type="button"
                onClick={() => void muatContoh()}
                disabled={aksi === "seed"}
                className="mt-4 h-11 rounded-sm border border-aksen px-4 text-sm text-aksen disabled:cursor-not-allowed disabled:border-garis-kuat disabled:text-tinta-lembut"
              >
                {aksi === "seed" ? "Memuat contoh…" : "Muat 12 contoh"}
              </button>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {produk.map((item) => (
                <li
                  key={item.id}
                  className="rounded-sm border border-garis bg-permukaan p-3 sm:p-4"
                >
                  <div className="flex gap-3">
                    {item.foto[0] ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPratinjau({
                            nama: item.nama,
                            foto: item.foto,
                            indeks: 0,
                          })
                        }
                        aria-label={`Lihat foto besar ${item.nama}`}
                        className="flex w-24 flex-none flex-col overflow-hidden rounded-sm border border-garis bg-permukaan text-left hover:border-aksen"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- foto tersimpan sebagai data URI base64 */}
                        <img
                          src={item.foto[0]}
                          alt={`Foto ${item.nama}`}
                          loading="lazy"
                          decoding="async"
                          className="h-20 w-full object-cover"
                        />
                        <span className="w-full border-t border-garis px-1 py-1 text-center text-[10px] leading-tight text-aksen">
                          Lihat foto
                        </span>
                      </button>
                    ) : (
                      <div className="flex h-20 w-24 flex-none items-center justify-center rounded-sm border border-dashed border-garis-kuat text-center text-xs text-tinta-lembut">
                        Tanpa foto
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-aksen">
                        {item.kode} · {item.kategori}
                      </p>
                      <p className="mt-1 break-words text-sm font-semibold leading-snug text-tinta">
                        {item.nama}
                      </p>
                      <p className="mt-1 text-sm tabular-nums text-tinta">
                        {formatRupiah(item.harga)}
                      </p>
                      <p
                        className={`mt-1 text-xs tabular-nums ${
                          item.stok === 0
                            ? "text-peringatan"
                            : "text-tinta-lembut"
                        }`}
                      >
                        {item.stok === 0
                          ? "Stok habis"
                          : `Stok ${item.stok}`}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-garis pt-3">
                    <form
                      key={`${item.id}-${item.stok}`}
                      onSubmit={(event) =>
                        void simpanStok(event, item.id)
                      }
                      className="flex items-end gap-2"
                    >
                      <div>
                        <label
                          htmlFor={`${idDasar}-stok-${item.id}`}
                          className="block text-xs text-tinta-lembut"
                        >
                          Stok
                        </label>
                        <input
                          id={`${idDasar}-stok-${item.id}`}
                          name="stok"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          step={1}
                          defaultValue={item.stok}
                          className="mt-1 h-11 w-20 rounded-sm border border-garis-kuat bg-permukaan px-2 text-sm tabular-nums text-tinta"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={aksi === item.id}
                        className="h-11 rounded-sm border border-aksen px-3 text-sm text-aksen disabled:cursor-not-allowed disabled:border-garis-kuat disabled:text-tinta-lembut"
                      >
                        Simpan
                      </button>
                    </form>

                    <button
                      type="button"
                      onClick={() => void bukaUbah(item.id)}
                      disabled={aksi === item.id}
                      className="h-11 rounded-sm border border-garis-kuat px-3 text-sm text-tinta hover:border-aksen disabled:cursor-not-allowed disabled:text-tinta-lembut"
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => void hapusBarang(item)}
                      disabled={aksi === item.id}
                      className="h-11 rounded-sm border border-garis-kuat px-3 text-sm text-peringatan disabled:cursor-not-allowed disabled:text-tinta-lembut"
                    >
                      Hapus
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <dialog
        ref={dialogFotoRef}
        onClose={() => setPratinjau(null)}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;

          const kotak = event.currentTarget.getBoundingClientRect();
          const diLuar =
            event.clientX < kotak.left ||
            event.clientX > kotak.right ||
            event.clientY < kotak.top ||
            event.clientY > kotak.bottom;
          if (diLuar) tutupPratinjau();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            geserFoto(-1);
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            geserFoto(1);
          }
        }}
        aria-labelledby="pratinjau-foto-nama"
        className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto rounded-sm border border-garis bg-permukaan p-0 text-tinta backdrop:bg-tinta/70"
      >
        {pratinjau ? (
          <div className="relative">
            <div className="flex items-start justify-between gap-3 border-b border-garis px-4 py-3 pr-16">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-widest text-aksen">
                  Pratinjau foto
                </p>
                <h2
                  id="pratinjau-foto-nama"
                  className="mt-0.5 break-words text-sm font-semibold text-tinta sm:text-base"
                >
                  {pratinjau.nama}
                </h2>
              </div>
              <span className="flex-none pt-1 text-xs tabular-nums text-tinta-lembut">
                {pratinjau.indeks + 1} / {pratinjau.foto.length}
              </span>
            </div>

            <button
              type="button"
              onClick={tutupPratinjau}
              aria-label="Tutup pratinjau foto"
              className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-sm border border-garis bg-permukaan text-xl leading-none text-tinta hover:border-aksen"
            >
              ×
            </button>

            <div className="flex items-center justify-center bg-tinta/5 p-3 sm:p-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- foto tersimpan sebagai data URI base64 */}
              <img
                src={pratinjau.foto[pratinjau.indeks]}
                alt={`Foto ${pratinjau.indeks + 1} ${pratinjau.nama}`}
                className="max-h-[68dvh] w-auto max-w-full rounded-sm object-contain"
              />
            </div>

            {pratinjau.foto.length > 1 ? (
              <div className="flex flex-wrap items-center justify-center gap-2 border-t border-garis p-3">
                {pratinjau.foto.map((src, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() =>
                      setPratinjau((lama) =>
                        lama ? { ...lama, indeks: index } : lama,
                      )
                    }
                    aria-pressed={index === pratinjau.indeks}
                    aria-label={`Lihat foto ${index + 1}`}
                    className={`h-16 w-20 overflow-hidden rounded-sm border ${
                      index === pratinjau.indeks
                        ? "border-aksen"
                        : "border-garis hover:border-garis-kuat"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- foto tersimpan sebagai data URI base64 */}
                    <img
                      src={src}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
