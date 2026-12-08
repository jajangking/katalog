const AWALAN = "katalog.v1";

const pendengar = new Set<() => void>();

function umumkan() {
  for (const dengar of pendengar) dengar();
}

function bisaSimpan() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function baca<T>(kunci: string, cadangan: T): T {
  if (!bisaSimpan()) return cadangan;
  try {
    const mentah = window.localStorage.getItem(kunci);
    return mentah ? (JSON.parse(mentah) as T) : cadangan;
  } catch {
    return cadangan;
  }
}

function tulis(kunci: string, nilai: unknown) {
  if (!bisaSimpan()) return;
  try {
    window.localStorage.setItem(kunci, JSON.stringify(nilai));
    umumkan();
  } catch {
    // Penyimpanan penuh atau diblokir; data tetap dipakai selama sesi halaman.
  }
}

function hapus(kunci: string) {
  if (!bisaSimpan()) return;
  try {
    window.localStorage.removeItem(kunci);
    umumkan();
  } catch {
    // Tidak ada yang bisa dilakukan bila penyimpanan diblokir.
  }
}

const kunciKeranjang = (telepon: string | null) =>
  telepon ? `${AWALAN}.keranjang.${telepon}` : `${AWALAN}.keranjang.tamu`;

const KUNCI_SESI = `${AWALAN}.sesi`;

export function bacaSesi(): string | null {
  const nilai = baca<unknown>(KUNCI_SESI, null);
  return typeof nilai === "string" && /^08\d{8,12}$/.test(nilai) ? nilai : null;
}

export function simpanSesi(telepon: string) {
  tulis(KUNCI_SESI, telepon);
  // Keranjang tamu ikut pindah saat nomor HP pertama kali dipakai.
  gabungkanKeranjangTamu(telepon);
}

export function hapusSesi() {
  hapus(KUNCI_SESI);
}

export function bacaKeranjang(telepon: string | null): Record<string, number> {
  const nilai = baca<unknown>(kunciKeranjang(telepon), {});
  if (typeof nilai !== "object" || nilai === null) return {};

  const hasil: Record<string, number> = {};
  for (const [id, jumlah] of Object.entries(nilai)) {
    if (typeof jumlah === "number" && Number.isInteger(jumlah) && jumlah > 0) {
      hasil[id] = jumlah;
    }
  }
  return hasil;
}

export function simpanKeranjang(
  telepon: string | null,
  isi: Record<string, number>,
) {
  tulis(kunciKeranjang(telepon), isi);
}

/** Memindahkan keranjang tamu ke keranjang nomor HP yang dipakai. */
export function gabungkanKeranjangTamu(telepon: string) {
  const tamu = bacaKeranjang(null);
  if (Object.keys(tamu).length === 0) return;

  const milikNomor = bacaKeranjang(telepon);
  for (const [id, jumlah] of Object.entries(tamu)) {
    milikNomor[id] = (milikNomor[id] ?? 0) + jumlah;
  }

  tulis(kunciKeranjang(telepon), milikNomor);
  hapus(kunciKeranjang(null));
}

/** Berlangganan perubahan penyimpanan, termasuk perubahan dari tab lain. */
export function langgananPenyimpanan(dengar: () => void) {
  pendengar.add(dengar);

  if (typeof window === "undefined") {
    return () => {
      pendengar.delete(dengar);
    };
  }

  const saatBerubah = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith(AWALAN)) dengar();
  };
  window.addEventListener("storage", saatBerubah);

  return () => {
    pendengar.delete(dengar);
    window.removeEventListener("storage", saatBerubah);
  };
}

export const KERANJANG_KOSONG: Record<string, number> = {};

let cacheKeranjang: { kunci: string; nilai: Record<string, number> } | null =
  null;

function mentah(kunci: string) {
  if (!bisaSimpan()) return "";
  return window.localStorage.getItem(kunci) ?? "";
}

export function keranjangSnapshot(
  telepon: string | null,
): Record<string, number> {
  if (!bisaSimpan()) return KERANJANG_KOSONG;

  const kunci = `${telepon ?? "tamu"}|${mentah(kunciKeranjang(telepon))}`;
  if (cacheKeranjang?.kunci === kunci) return cacheKeranjang.nilai;

  const nilai = bacaKeranjang(telepon);
  cacheKeranjang = { kunci, nilai };
  return nilai;
}
