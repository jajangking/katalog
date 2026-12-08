"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { Produk } from "@/lib/produk";
import { formatRupiah } from "@/lib/produk";
import type {
  BarisPesanan,
  MetodePembayaran,
  PesananServer,
} from "@/lib/pesanan";
import { labelMetode } from "@/lib/pesanan";
import { simpanSesi } from "@/lib/penyimpanan";
import { normalisasiTelepon, teleponValid } from "@/lib/telepon";
import { NOMOR_WHATSAPP_TAMPIL, tautanWhatsapp } from "@/lib/toko";

type Kesalahan = {
  nama?: string;
  telepon?: string;
};

type KurangStok = {
  id: string;
  nama: string;
  sisa: number;
  jumlah: number;
};

type Props = {
  barang: BarisPesanan[];
  /** Dipakai untuk foto dan sisa stok; harga final tetap dihitung server. */
  produk: Produk[];
  /** Dipanggil setelah pesanan tercatat di server, dengan nomor HP yang dipakai. */
  onPesananDibuat?: (telepon: string) => void;
  /** Dipanggil setelah pesanan server dibatalkan untuk mengembalikan keranjang. */
  onUbahData?: (telepon: string) => void;
};

function CatatanQris() {
  return (
    <div className="mt-3 border-t border-garis pt-3 text-left text-xs leading-relaxed text-tinta-lembut">
      <p className="font-mono text-[10px] uppercase tracking-widest text-aksen">
        QRIS resmi
      </p>
      <p className="mt-1">
        Atas nama:{" "}
        <span className="font-medium text-tinta">ELECTRICITY - ART</span>
      </p>
      <p>
        NMID:{" "}
        <span className="tabular-nums text-tinta">ID1026497510309</span>
      </p>
      <p>
        Kode merchant: <span className="text-tinta">A01</span>
      </p>
      <p className="mt-1">
        Resmi hanya jika data di atas tertera. QRIS lain yang mengatasnamakan
        toko ini adalah palsu.
      </p>
    </div>
  );
}

export function FormulirCheckout({
  barang,
  produk,
  onPesananDibuat,
  onUbahData,
}: Props) {
  const idDasar = useId();
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [telepon, setTelepon] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [metode, setMetode] = useState<MetodePembayaran>("tanya");
  const [kesalahan, setKesalahan] = useState<Kesalahan>({});
  const [ringkasan, setRingkasan] = useState<PesananServer | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const [membatalkan, setMembatalkan] = useState(false);
  const [galatKirim, setGalatKirim] = useState("");
  const [galatRingkasan, setGalatRingkasan] = useState("");
  const [kurangStok, setKurangStok] = useState<KurangStok[]>([]);

  const foto = useMemo(
    () => new Map(produk.map((item) => [item.id, item.foto[0]])),
    [produk],
  );
  const petaProduk = useMemo(
    () => new Map(produk.map((item) => [item.id, item])),
    [produk],
  );

  const stokLokalKurang = useMemo(() => {
    const hasil: KurangStok[] = [];
    for (const item of barang) {
      const data = petaProduk.get(item.id);
      if (!data || item.jumlah > data.stok) {
        hasil.push({
          id: item.id,
          nama: item.nama,
          sisa: data?.stok ?? 0,
          jumlah: item.jumlah,
        });
      }
    }
    return hasil;
  }, [barang, petaProduk]);

  const kekuranganTampil =
    kurangStok.length > 0 ? kurangStok : stokLokalKurang;

  const total = barang.reduce(
    (jumlah, item) => jumlah + item.harga * item.jumlah,
    0,
  );
  const barangTampil = ringkasan?.barang ?? barang;
  const totalTampil = ringkasan?.total ?? total;
  const bisaPesan = barang.length > 0 && stokLokalKurang.length === 0;

  function susunPesan(data: PesananServer) {
    const baris = [
      data.metode === "tanya"
        ? `Halo, saya sudah mencatat pertanyaan (kode ${data.kode}):`
        : `Halo, saya sudah mencatat pesanan (kode ${data.kode}):`,
      "",
      "Barang:",
      ...data.barang.map(
        (item) =>
          `- ${item.nama} (${item.kode}) × ${item.jumlah} = ${formatRupiah(
            item.harga * item.jumlah,
          )}`,
      ),
      "",
      `Total barang: ${formatRupiah(data.total)} (belum termasuk ongkir)`,
      `Pembayaran: ${labelMetode[data.metode]}`,
      "",
      `Nama: ${data.nama}`,
      `Nomor HP: ${data.telepon}`,
      `Lokasi: ${data.lokasi || "Tidak diisi"}`,
    ];

    if (data.metode === "qris") {
      const asal = typeof window === "undefined" ? "" : window.location.origin;
      baris.push(
        "",
        "QRIS resmi (bisa dibuka dan dipindai kapan saja):",
        `${asal}/qris/${Math.round(data.total)}`,
        "Atas nama: ELECTRICITY - ART",
        "NMID: ID1026497510309",
        "A01",
        "Resmi hanya jika data ini tertera. Selain itu palsu.",
        "",
        "Saya akan mengirim bukti pembayaran QRIS di chat ini.",
      );
    }

    if (data.metode === "tanya") {
      baris.push(
        "",
        "Saya belum membayar. Mohon konfirmasi stok, ongkir, dan cara pembayaran.",
      );
    } else {
      baris.push(
        "",
        data.metode === "cod"
          ? "Saya bayar tunai saat barang diterima."
          : "Saya akan membayar lewat QRIS di atas.",
        data.stokDikunci
          ? "Stok sudah dikunci untuk pesanan ini."
          : "Mohon konfirmasi ketersediaan stok.",
      );
    }

    return baris.join("\n");
  }

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bisaPesan || mengirim) return;

    const kesalahanBaru: Kesalahan = {};
    if (nama.trim().length < 2) {
      kesalahanBaru.nama = "Isi nama penerima, minimal 2 karakter.";
    }

    const teleponBersih = normalisasiTelepon(telepon);
    if (!teleponValid(teleponBersih)) {
      kesalahanBaru.telepon =
        "Gunakan nomor Indonesia, misalnya 081234567890.";
    }

    setKesalahan(kesalahanBaru);
    if (Object.keys(kesalahanBaru).length > 0) return;

    setMengirim(true);
    setGalatKirim("");
    setKurangStok([]);

    try {
      const respons = await fetch("/api/pesanan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: nama.trim(),
          telepon: teleponBersih,
          lokasi: lokasi.trim(),
          metode,
          barang: barang.map((item) => ({
            id: item.id,
            jumlah: item.jumlah,
          })),
        }),
      });

      const data = (await respons.json().catch(() => ({}))) as {
        pesan?: string;
        pesanan?: PesananServer;
        kekurangan?: { id: string; nama: string; sisa: number }[];
      };

      if (!respons.ok) {
        if (respons.status === 409 && data.kekurangan) {
          setKurangStok(
            data.kekurangan.map((item) => ({
              ...item,
              jumlah:
                barang.find((baris) => baris.id === item.id)?.jumlah ?? 0,
            })),
          );
        } else {
          setGalatKirim(data.pesan || "Pesanan gagal dibuat. Coba lagi.");
        }
        return;
      }

      if (!data.pesanan) {
        setGalatKirim("Server tidak mengembalikan data pesanan.");
        return;
      }

      simpanSesi(data.pesanan.telepon);
      onPesananDibuat?.(data.pesanan.telepon);
      setRingkasan(data.pesanan);
    } catch {
      setGalatKirim("Tidak bisa menghubungi server. Periksa koneksi.");
    } finally {
      setMengirim(false);
    }
  }

  async function ubahData() {
    if (!ringkasan || membatalkan) return;

    if (
      !window.confirm(
        "Batalkan pesanan ini dan kembalikan stok? Jika rincian sudah dikirim lewat WhatsApp, beri tahu penjual.",
      )
    ) {
      return;
    }

    setMembatalkan(true);
    setGalatRingkasan("");

    try {
      const respons = await fetch(
        `/api/pesanan/${encodeURIComponent(ringkasan.kode)}/batal`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ telepon: ringkasan.telepon }),
        },
      );
      const data = (await respons.json().catch(() => ({}))) as {
        pesan?: string;
      };

      if (!respons.ok) {
        setGalatRingkasan(
          data.pesan || "Pesanan gagal dibatalkan. Coba lagi.",
        );
        return;
      }

      setGalatRingkasan("");
      setKurangStok([]);
      onUbahData?.(ringkasan.telepon);
      setRingkasan(null);
      router.refresh();
    } catch {
      setGalatRingkasan(
        "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setMembatalkan(false);
    }
  }

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        {ringkasan ? (
          <div className="rounded-sm border border-garis bg-permukaan p-4 sm:p-5">
            <p className="font-mono text-[11px] uppercase tracking-widest text-aksen">
              Tercatat di server
            </p>
            <h2 className="mt-2 text-lg font-semibold text-tinta">
              {ringkasan.metode === "tanya"
                ? "Pertanyaan tercatat"
                : "Pesanan tercatat"}
            </h2>

            <dl className="mt-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-garis py-2">
                <dt className="text-tinta-lembut">Kode</dt>
                <dd className="text-right font-mono text-xs text-tinta">
                  {ringkasan.kode}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-garis py-2">
                <dt className="text-tinta-lembut">Nama</dt>
                <dd className="text-right text-tinta">{ringkasan.nama}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-garis py-2">
                <dt className="text-tinta-lembut">Nomor HP</dt>
                <dd className="text-right tabular-nums text-tinta">
                  {ringkasan.telepon}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-garis py-2">
                <dt className="text-tinta-lembut">Lokasi</dt>
                <dd className="text-right text-tinta">
                  {ringkasan.lokasi || "Tidak diisi"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-garis py-2">
                <dt className="text-tinta-lembut">Pembayaran</dt>
                <dd className="text-right text-tinta">
                  {labelMetode[ringkasan.metode]}
                </dd>
              </div>
            </dl>

            <div className="mt-3 border-t border-garis pt-3 text-sm">
              <p className="text-tinta-lembut">Barang</p>
              <ul className="mt-1 space-y-1">
                {ringkasan.barang.map((item) => (
                  <li
                    key={item.id}
                    className="flex justify-between gap-3"
                  >
                    <span className="text-tinta">
                      {item.nama} × {item.jumlah}
                    </span>
                    <span className="flex-none tabular-nums text-tinta">
                      {formatRupiah(item.harga * item.jumlah)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex justify-between gap-3 border-t border-garis pt-2 font-semibold">
                <span className="text-tinta">Total</span>
                <span className="tabular-nums text-tinta">
                  {formatRupiah(ringkasan.total)}
                </span>
              </div>
            </div>

            {ringkasan.metode === "qris" ? (
              <div className="mt-4 rounded-sm border border-garis bg-permukaan p-4 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- PNG QRIS dibuat oleh route server */}
                <img
                  src={`/api/qris/${Math.round(ringkasan.total)}`}
                  alt={`Kode QRIS dengan nominal ${formatRupiah(
                    ringkasan.total,
                  )}`}
                  className="mx-auto w-60 max-w-full"
                />
                <p className="mt-2 text-sm font-semibold tabular-nums text-tinta">
                  {formatRupiah(ringkasan.total)}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-tinta-lembut">
                  Nominal sudah tertanam di kode QR. Periksa nominal di aplikasi
                  pembayaran sebelum membayar.
                </p>
                <Link
                  href={`/qris/${Math.round(ringkasan.total)}`}
                  className="mt-2 inline-block text-xs text-aksen underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
                >
                  Buka halaman QRIS
                </Link>
                <CatatanQris />
              </div>
            ) : null}

            <div className="mt-4 rounded-sm border border-garis bg-aksen-lembut p-3 text-sm leading-relaxed text-tinta">
              {ringkasan.metode === "tanya"
                ? "Pertanyaan sudah masuk ke database penjual. Stok belum dikunci sampai penjual mengonfirmasi."
                : ringkasan.stokDikunci
                  ? "Pesanan sudah masuk ke database penjual dan stok dikunci untuk pesanan ini. Kirim rincian lewat WhatsApp agar penjual menerima notifikasi."
                  : "Pesanan sudah masuk ke database penjual. Kirim rincian lewat WhatsApp agar penjual menerima notifikasi."}
            </div>

            {galatRingkasan ? (
              <p
                role="alert"
                className="mt-3 rounded-sm border border-garis p-3 text-sm text-peringatan"
              >
                {galatRingkasan}
              </p>
            ) : null}

            <a
              href={tautanWhatsapp(susunPesan(ringkasan))}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex h-11 w-full items-center justify-center rounded-sm bg-aksen px-4 text-sm text-white"
            >
              {ringkasan.metode === "tanya"
                ? "Tanya lewat WhatsApp"
                : "Kirim pesanan via WhatsApp"}
            </a>
            <p className="mt-2 text-xs leading-relaxed text-tinta-lembut">
              Pesan dikirim ke WhatsApp penjual {NOMOR_WHATSAPP_TAMPIL}. Periksa
              rincian dan nominal sebelum menekan kirim.
            </p>

            <Link
              href="/pesanan"
              className="mt-3 flex h-11 w-full items-center justify-center rounded-sm border border-garis-kuat px-3 text-sm text-tinta hover:border-aksen"
            >
              Lihat pesanan saya
            </Link>

            <button
              type="button"
              onClick={() => void ubahData()}
              disabled={membatalkan}
              className="mt-2 h-11 w-full rounded-sm px-3 text-sm text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:text-tinta hover:decoration-aksen disabled:cursor-not-allowed disabled:text-garis-kuat"
            >
              {membatalkan ? "Membatalkan…" : "Ubah data"}
            </button>
            <p className="mt-1 text-xs leading-relaxed text-tinta-lembut">
              Ubah data akan membatalkan pesanan ini dan mengembalikan stok.
            </p>
          </div>
        ) : (
          <form noValidate onSubmit={kirim}>
            <div>
              <label
                htmlFor={`${idDasar}-nama`}
                className="block text-sm text-tinta"
              >
                Nama penerima
              </label>
              <input
                id={`${idDasar}-nama`}
                type="text"
                value={nama}
                onChange={(event) => setNama(event.target.value)}
                autoComplete="name"
                aria-invalid={Boolean(kesalahan.nama)}
                aria-describedby={
                  kesalahan.nama ? `${idDasar}-nama-error` : undefined
                }
                className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 text-base text-tinta"
              />
              {kesalahan.nama ? (
                <p
                  id={`${idDasar}-nama-error`}
                  className="mt-1 text-sm text-peringatan"
                >
                  {kesalahan.nama}
                </p>
              ) : null}
            </div>

            <div className="mt-4">
              <label
                htmlFor={`${idDasar}-telepon`}
                className="block text-sm text-tinta"
              >
                Nomor HP
              </label>
              <input
                id={`${idDasar}-telepon`}
                type="tel"
                inputMode="tel"
                value={telepon}
                onChange={(event) => setTelepon(event.target.value)}
                placeholder="081234567890"
                autoComplete="tel"
                aria-invalid={Boolean(kesalahan.telepon)}
                aria-describedby={
                  kesalahan.telepon ? `${idDasar}-telepon-error` : undefined
                }
                className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 text-base text-tinta placeholder:text-tinta-lembut/70"
              />
              {kesalahan.telepon ? (
                <p
                  id={`${idDasar}-telepon-error`}
                  className="mt-1 text-sm text-peringatan"
                >
                  {kesalahan.telepon}
                </p>
              ) : null}
            </div>

            <div className="mt-4">
              <label
                htmlFor={`${idDasar}-lokasi`}
                className="block text-sm text-tinta"
              >
                Lokasi atau alamat{" "}
                <span className="text-tinta-lembut">(opsional)</span>
              </label>
              <textarea
                id={`${idDasar}-lokasi`}
                value={lokasi}
                onChange={(event) => setLokasi(event.target.value)}
                rows={3}
                autoComplete="street-address"
                className="mt-1 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 py-2 text-base text-tinta"
              />
            </div>

            <fieldset className="mt-4">
              <legend className="text-sm text-tinta">
                Metode pembayaran
              </legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <label
                  className={`flex cursor-pointer flex-col gap-1 rounded-sm border p-3 ${
                    metode === "qris"
                      ? "border-aksen bg-aksen-lembut"
                      : "border-garis-kuat"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-tinta">
                    <input
                      type="radio"
                      name={`${idDasar}-metode`}
                      value="qris"
                      checked={metode === "qris"}
                      onChange={() => setMetode("qris")}
                      className="h-4 w-4 accent-aksen"
                    />
                    QRIS
                  </span>
                  <span className="pl-6 text-xs text-tinta-lembut">
                    Bayar dengan scan setelah pesanan dicatat
                  </span>
                </label>

                <label
                  className={`flex cursor-pointer flex-col gap-1 rounded-sm border p-3 ${
                    metode === "cod"
                      ? "border-aksen bg-aksen-lembut"
                      : "border-garis-kuat"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-tinta">
                    <input
                      type="radio"
                      name={`${idDasar}-metode`}
                      value="cod"
                      checked={metode === "cod"}
                      onChange={() => setMetode("cod")}
                      className="h-4 w-4 accent-aksen"
                    />
                    COD
                  </span>
                  <span className="pl-6 text-xs text-tinta-lembut">
                    Bayar saat barang diterima
                  </span>
                </label>

                <label
                  className={`flex cursor-pointer flex-col gap-1 rounded-sm border p-3 ${
                    metode === "tanya"
                      ? "border-aksen bg-aksen-lembut"
                      : "border-garis-kuat"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-tinta">
                    <input
                      type="radio"
                      name={`${idDasar}-metode`}
                      value="tanya"
                      checked={metode === "tanya"}
                      onChange={() => setMetode("tanya")}
                      className="h-4 w-4 accent-aksen"
                    />
                    Tanya dulu
                  </span>
                  <span className="pl-6 text-xs text-tinta-lembut">
                    Diskusi via WhatsApp
                  </span>
                </label>
              </div>
            </fieldset>

            {metode === "qris" ? (
              <p className="mt-3 rounded-sm border border-garis bg-permukaan p-4 text-sm leading-relaxed text-tinta-lembut">
                Kode QRIS dengan nominal akhir muncul setelah pesanan dicatat.
                Nominal dihitung server dari harga dan stok terbaru.
              </p>
            ) : metode === "cod" ? (
              <p className="mt-3 rounded-sm border border-garis bg-permukaan p-4 text-sm leading-relaxed text-tinta-lembut">
                Bayar tunai saat barang diterima. Stok dikunci setelah pesanan
                dicatat.
              </p>
            ) : (
              <p className="mt-3 rounded-sm border border-garis bg-permukaan p-4 text-sm leading-relaxed text-tinta-lembut">
                Belum perlu bayar sekarang. Pertanyaan dicatat dulu, lalu
                dilanjutkan lewat WhatsApp. Stok belum dikunci.
              </p>
            )}

            {kekuranganTampil.length > 0 ? (
              <div className="mt-4 rounded-sm border border-garis bg-permukaan p-3 text-sm text-peringatan">
                <p>Stok tidak cukup untuk:</p>
                <ul className="mt-1 list-inside list-disc space-y-1">
                  {kekuranganTampil.map((item) => (
                    <li key={item.id}>
                      {item.nama}: diminta {item.jumlah}, tersisa {item.sisa}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs leading-relaxed text-tinta-lembut">
                  Kurangi jumlah di keranjang atau muat ulang stok.
                </p>
                <button
                  type="button"
                  onClick={() => router.refresh()}
                  className="mt-2 h-11 rounded-sm border border-garis-kuat px-3 text-sm text-tinta hover:border-aksen"
                >
                  Muat ulang stok
                </button>
              </div>
            ) : null}

            {galatKirim ? (
              <p
                role="alert"
                className="mt-4 rounded-sm border border-garis bg-permukaan p-3 text-sm text-peringatan"
              >
                {galatKirim}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!bisaPesan || mengirim}
              className="mt-5 h-11 w-full rounded-sm bg-aksen px-4 text-sm text-white disabled:cursor-not-allowed disabled:bg-garis-kuat"
            >
              {mengirim
                ? "Menyimpan…"
                : metode === "tanya"
                  ? "Simpan pertanyaan"
                  : "Buat pesanan"}
            </button>
            <p className="mt-2 text-xs leading-relaxed text-tinta-lembut">
              Setelah menekan tombol ini, pesanan dicatat di server. Kirim
              rincian lewat WhatsApp agar penjual menerima notifikasi.
            </p>
          </form>
        )}
      </div>

      <aside className="order-first md:order-last">
        <div className="overflow-hidden rounded-sm border border-garis bg-permukaan">
          <ul className="divide-y divide-garis">
            {barangTampil.map((item, index) => {
              const gambar = foto.get(item.id);
              return (
                <li
                  key={`${item.id}-${index}`}
                  className="flex gap-3 p-3 sm:p-4"
                >
                  {gambar ? (
                    /* eslint-disable-next-line @next/next/no-img-element -- gambar tersimpan sebagai data URI base64 */
                    <img
                      src={gambar}
                      alt={`Foto ${item.nama}`}
                      className="h-16 w-20 flex-none rounded-sm border border-garis object-cover"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-aksen">
                      {item.kode}
                    </p>
                    <p className="mt-0.5 break-words text-sm font-medium leading-snug text-tinta">
                      {item.nama}
                    </p>
                    <p className="mt-1 text-xs text-tinta-lembut">
                      {formatRupiah(item.harga)} × {item.jumlah}
                    </p>
                  </div>
                  <p className="flex-none text-sm tabular-nums text-tinta">
                    {formatRupiah(item.harga * item.jumlah)}
                  </p>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-garis p-3 sm:p-4">
            <div className="flex justify-between gap-3 text-sm font-semibold">
              <span className="text-tinta">Total</span>
              <span className="tabular-nums text-tinta">
                {formatRupiah(totalTampil)}
              </span>
            </div>
            <p className="mt-2 text-xs text-tinta-lembut">
              Ongkir belum termasuk dan dikonfirmasi penjual.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
