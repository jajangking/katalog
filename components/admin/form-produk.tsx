"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { FormEvent } from "react";
import type { Produk, Spesifikasi } from "@/lib/produk";
import { formatRupiah } from "@/lib/produk";

const MAKS_FOTO = 3;
const BATAS_TOTAL_FOTO = 480_000;
const BATAS_SATU_FOTO = 180_000;

type Props = {
  produk?: Produk;
  onSelesai: () => void;
  onBatal: () => void;
};

async function kompresGambar(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Format foto harus JPG, PNG, atau WebP.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Ukuran foto maksimal 8 MB sebelum dikompres.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const sisiMaks = 1100;
    const skala = Math.min(
      1,
      sisiMaks / Math.max(bitmap.width, bitmap.height),
    );
    const lebar = Math.max(1, Math.round(bitmap.width * skala));
    const tinggi = Math.max(1, Math.round(bitmap.height * skala));

    const kanvas = document.createElement("canvas");
    kanvas.width = lebar;
    kanvas.height = tinggi;
    const konteks = kanvas.getContext("2d");
    if (!konteks) {
      throw new Error("Browser tidak bisa memproses foto.");
    }

    konteks.fillStyle = "#fffdf9";
    konteks.fillRect(0, 0, lebar, tinggi);
    konteks.drawImage(bitmap, 0, 0, lebar, tinggi);

    let kualitas = 0.72;
    let data = kanvas.toDataURL("image/jpeg", kualitas);
    while (data.length > BATAS_SATU_FOTO && kualitas > 0.4) {
      kualitas = Math.round((kualitas - 0.08) * 100) / 100;
      data = kanvas.toDataURL("image/jpeg", kualitas);
    }

    if (data.length > BATAS_SATU_FOTO) {
      throw new Error(
        "Foto masih terlalu besar setelah dikompres. Pilih foto lain.",
      );
    }

    return data;
  } finally {
    bitmap.close?.();
  }
}

export function FormProduk({ produk, onSelesai, onBatal }: Props) {
  const idDasar = useId();
  const router = useRouter();

  const [nama, setNama] = useState(produk?.nama ?? "");
  const [kode, setKode] = useState(produk?.kode ?? "");
  const [kategori, setKategori] = useState(produk?.kategori ?? "");
  const [keterangan, setKeterangan] = useState(produk?.keterangan ?? "");
  const [harga, setHarga] = useState(
    produk ? String(produk.harga) : "",
  );
  const [stok, setStok] = useState(produk ? String(produk.stok) : "");
  const [foto, setFoto] = useState<string[]>(
    produk?.foto.slice(0, MAKS_FOTO) ?? [],
  );
  const [spesifikasi, setSpesifikasi] = useState<Spesifikasi[]>(
    produk && produk.spesifikasi.length > 0
      ? produk.spesifikasi.map((item) => ({ ...item }))
      : [{ label: "", nilai: "" }],
  );
  const [galat, setGalat] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [memprosesFoto, setMemprosesFoto] = useState(false);

  const totalFoto = foto.reduce((jumlah, item) => jumlah + item.length, 0);

  async function pilihFoto(index: number, file: File | undefined) {
    if (!file) return;
    setGalat("");
    setMemprosesFoto(true);
    try {
      const data = await kompresGambar(file);
      setFoto((lama) => {
        const baru = [...lama];
        baru[index] = data;
        return baru.slice(0, MAKS_FOTO);
      });
    } catch (error) {
      setGalat(
        error instanceof Error ? error.message : "Foto gagal diproses.",
      );
    } finally {
      setMemprosesFoto(false);
    }
  }

  function hapusFoto(index: number) {
    setFoto((lama) => lama.filter((_, posisi) => posisi !== index));
  }

  function ubahBaris(
    index: number,
    kolom: keyof Spesifikasi,
    nilai: string,
  ) {
    setSpesifikasi((lama) =>
      lama.map((baris, posisi) =>
        posisi === index ? { ...baris, [kolom]: nilai } : baris,
      ),
    );
  }

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalat("");

    const hargaAngka = Number(harga);
    const stokAngka = Number(stok);

    if (nama.trim().length < 2) {
      setGalat("Isi nama barang, minimal 2 karakter.");
      return;
    }
    if (!kode.trim()) {
      setGalat("Isi kode barang, misalnya ELK-04.");
      return;
    }
    if (kategori.trim().length < 2) {
      setGalat("Isi kategori barang.");
      return;
    }
    if (keterangan.trim().length < 10) {
      setGalat("Isi keterangan minimal 10 karakter.");
      return;
    }
    if (!Number.isSafeInteger(hargaAngka) || hargaAngka < 0) {
      setGalat("Harga harus bilangan bulat 0 atau lebih.");
      return;
    }
    if (!Number.isSafeInteger(stokAngka) || stokAngka < 0) {
      setGalat("Stok harus bilangan bulat 0 atau lebih.");
      return;
    }
    if (foto.length === 0) {
      setGalat("Pilih minimal satu foto barang.");
      return;
    }
    if (totalFoto > BATAS_TOTAL_FOTO) {
      setGalat(
        "Total ukuran foto terlalu besar. Hapus atau ganti dengan foto yang lebih kecil.",
      );
      return;
    }

    const spesifikasiBersih = spesifikasi
      .map((baris) => ({
        label: baris.label.trim(),
        nilai: baris.nilai.trim(),
      }))
      .filter((baris) => baris.label || baris.nilai);

    setMengirim(true);
    try {
      const respons = await fetch(
        produk ? `/api/admin/produk/${produk.id}` : "/api/admin/produk",
        {
          method: produk ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nama,
            kode,
            kategori,
            keterangan,
            harga: hargaAngka,
            stok: stokAngka,
            foto,
            spesifikasi: spesifikasiBersih,
          }),
        },
      );

      if (respons.status === 401) {
        router.replace("/admin/masuk");
        return;
      }

      const data = (await respons.json().catch(() => ({}))) as {
        pesan?: string;
      };
      if (!respons.ok) {
        setGalat(data.pesan || "Barang gagal disimpan.");
        return;
      }

      onSelesai();
    } catch {
      setGalat("Tidak bisa menghubungi server. Periksa koneksi.");
    } finally {
      setMengirim(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={simpan}
      className="mt-4 rounded-sm border border-garis bg-permukaan p-4 sm:p-5"
    >
      <h2 className="text-lg font-semibold text-tinta">
        {produk ? `Ubah ${produk.nama}` : "Tambah barang"}
      </h2>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idDasar}-nama`} className="block text-sm text-tinta">
            Nama barang
          </label>
          <input
            id={`${idDasar}-nama`}
            type="text"
            value={nama}
            onChange={(event) => setNama(event.target.value)}
            className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 text-base text-tinta"
          />
        </div>

        <div>
          <label htmlFor={`${idDasar}-kode`} className="block text-sm text-tinta">
            Kode barang
          </label>
          <input
            id={`${idDasar}-kode`}
            type="text"
            value={kode}
            onChange={(event) => setKode(event.target.value.toUpperCase())}
            placeholder="ELK-04"
            className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 font-mono text-base uppercase text-tinta"
          />
        </div>

        <div>
          <label
            htmlFor={`${idDasar}-kategori`}
            className="block text-sm text-tinta"
          >
            Kategori
          </label>
          <input
            id={`${idDasar}-kategori`}
            type="text"
            value={kategori}
            onChange={(event) => setKategori(event.target.value)}
            placeholder="Elektronik"
            className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 text-base text-tinta"
          />
        </div>

        <div>
          <label
            htmlFor={`${idDasar}-harga`}
            className="block text-sm text-tinta"
          >
            Harga (Rp)
          </label>
          <input
            id={`${idDasar}-harga`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1000}
            value={harga}
            onChange={(event) => setHarga(event.target.value)}
            className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 text-base tabular-nums text-tinta"
          />
        </div>

        <div>
          <label htmlFor={`${idDasar}-stok`} className="block text-sm text-tinta">
            Stok
          </label>
          <input
            id={`${idDasar}-stok`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={stok}
            onChange={(event) => setStok(event.target.value)}
            className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 text-base tabular-nums text-tinta"
          />
          <p className="mt-1 text-xs text-tinta-lembut">
            Stok 0 membuat barang tampil habis dan tidak bisa dipesan.
          </p>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`${idDasar}-keterangan`}
            className="block text-sm text-tinta"
          >
            Keterangan
          </label>
          <textarea
            id={`${idDasar}-keterangan`}
            value={keterangan}
            onChange={(event) => setKeterangan(event.target.value)}
            rows={3}
            className="mt-1 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 py-2 text-base text-tinta"
          />
        </div>
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm text-tinta">Foto barang</p>
          <p className="text-xs tabular-nums text-tinta-lembut">
            {foto.length}/{MAKS_FOTO} · {Math.round(totalFoto / 1024)} KB
          </p>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-tinta-lembut">
          Foto dikompres otomatis di browser. Format JPG, PNG, atau WebP.
        </p>

        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: MAKS_FOTO }).map((_, index) => {
            const gambar = foto[index];
            const idInput = `${idDasar}-foto-${index}`;
            return (
              <div
                key={index}
                className="rounded-sm border border-garis p-2"
              >
                {gambar ? (
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element -- foto tersimpan sebagai data URI base64 */}
                    <img
                      src={gambar}
                      alt={`Foto ${index + 1} ${nama || "barang"}`}
                      className="aspect-[4/3] w-full rounded-sm border border-garis object-cover"
                    />
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <label
                        htmlFor={idInput}
                        className="cursor-pointer text-xs text-aksen underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
                      >
                        Ganti
                      </label>
                      <button
                        type="button"
                        onClick={() => hapusFoto(index)}
                        className="text-xs text-peringatan underline decoration-garis-kuat underline-offset-4 hover:decoration-peringatan"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor={idInput}
                    className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-sm border border-dashed border-garis-kuat text-center text-xs text-tinta-lembut hover:border-aksen"
                  >
                    Pilih foto {index + 1}
                  </label>
                )}
                <input
                  id={idInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(event) => {
                    const berkas = event.target.files?.[0];
                    event.target.value = "";
                    void pilihFoto(index, berkas);
                  }}
                />
              </div>
            );
          })}
        </div>
        {memprosesFoto ? (
          <p role="status" className="mt-2 text-sm text-tinta-lembut">
            Memproses foto…
          </p>
        ) : null}
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm text-tinta">Spesifikasi</p>
          <button
            type="button"
            onClick={() =>
              setSpesifikasi((lama) =>
                lama.length >= 12
                  ? lama
                  : [...lama, { label: "", nilai: "" }],
              )
            }
            className="text-xs text-aksen underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
          >
            Tambah baris
          </button>
        </div>
        <p className="mt-1 text-xs text-tinta-lembut">
          Opsional. Contoh: Berat / 320 g.
        </p>

        <ul className="mt-2 space-y-2">
          {spesifikasi.map((baris, index) => (
            <li key={index} className="flex flex-wrap items-start gap-2">
              <input
                type="text"
                value={baris.label}
                onChange={(event) =>
                  ubahBaris(index, "label", event.target.value)
                }
                aria-label={`Label spesifikasi ${index + 1}`}
                placeholder="Label"
                className="h-11 min-w-0 flex-1 rounded-sm border border-garis-kuat bg-permukaan px-2 text-sm text-tinta"
              />
              <input
                type="text"
                value={baris.nilai}
                onChange={(event) =>
                  ubahBaris(index, "nilai", event.target.value)
                }
                aria-label={`Nilai spesifikasi ${index + 1}`}
                placeholder="Nilai"
                className="h-11 min-w-0 flex-[1.4] rounded-sm border border-garis-kuat bg-permukaan px-2 text-sm text-tinta"
              />
              <button
                type="button"
                onClick={() =>
                  setSpesifikasi((lama) =>
                    lama.length <= 1
                      ? [{ label: "", nilai: "" }]
                      : lama.filter((_, posisi) => posisi !== index),
                  )
                }
                className="h-11 px-2 text-xs text-peringatan underline decoration-garis-kuat underline-offset-4 hover:decoration-peringatan"
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
      </div>

      {galat ? (
        <p
          role="alert"
          className="mt-4 rounded-sm border border-garis bg-permukaan p-3 text-sm text-peringatan"
        >
          {galat}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={mengirim || memprosesFoto}
          className="h-11 rounded-sm bg-aksen px-4 text-sm text-white disabled:cursor-not-allowed disabled:bg-garis-kuat"
        >
          {mengirim
            ? "Menyimpan…"
            : produk
              ? "Simpan perubahan"
              : "Simpan barang"}
        </button>
        <button
          type="button"
          onClick={onBatal}
          className="h-11 rounded-sm border border-garis-kuat px-4 text-sm text-tinta hover:border-aksen"
        >
          Batal
        </button>
      </div>

      {produk ? (
        <p className="mt-3 text-xs text-tinta-lembut">
          Harga saat ini {formatRupiah(produk.harga)}. Perubahan harga hanya
          berlaku untuk pesanan baru.
        </p>
      ) : null}
    </form>
  );
}
