"use client";

import { useEffect, useState } from "react";

type Statistik = {
  total: number;
  aktif: number;
};

type Props = {
  /** "publik" menampilkan satu baris ringkas di halaman katalog. */
  tampilan?: "panel" | "publik";
};

const JEDA_SEGAR_MS = 30_000;

export function StatistikPengunjung({ tampilan = "panel" }: Props) {
  const [statistik, setStatistik] = useState<Statistik | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    let dibatalkan = false;

    async function ambil() {
      try {
        const hostname = window.location.hostname;
        const lokal = hostname === "localhost" || hostname === "127.0.0.1";
        const respons = await fetch("/api/pengunjung", {
          // Di lokal, baca angka saja agar kunjungan pengembangan tidak
          // menambah statistik produksi. Di produksi, POST sekaligus mencatat
          // pengunjung dan mengembalikan angka terbaru.
          method: tampilan === "publik" && !lokal ? "POST" : "GET",
          cache: "no-store",
        });
        if (!respons.ok) {
          if (!dibatalkan) setGagal(true);
          return;
        }

        const data = (await respons.json()) as Partial<Statistik>;
        if (dibatalkan) return;

        setStatistik({
          total: typeof data.total === "number" ? data.total : 0,
          aktif: typeof data.aktif === "number" ? data.aktif : 0,
        });
        setGagal(false);
      } catch {
        if (!dibatalkan) setGagal(true);
      }
    }

    function ambilBilaTerlihat() {
      if (!dibatalkan && document.visibilityState === "visible") {
        void ambil();
      }
    }

    void ambil();
    const interval = window.setInterval(ambilBilaTerlihat, JEDA_SEGAR_MS);
    document.addEventListener("visibilitychange", ambilBilaTerlihat);

    return () => {
      dibatalkan = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", ambilBilaTerlihat);
    };
  }, [tampilan]);

  if (tampilan === "publik") {
    return (
      <p className="mt-3 text-xs tabular-nums text-tinta-lembut">
        {statistik
          ? `${statistik.total} pengunjung · ${statistik.aktif} aktif sekarang`
          : gagal
            ? "Statistik pengunjung tidak tersedia."
            : "Memuat statistik pengunjung…"}
      </p>
    );
  }

  return (
    <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-y border-garis py-2 text-sm">
      <div className="flex items-baseline gap-2">
        <dt className="text-tinta-lembut">Pengunjung</dt>
        <dd className="font-semibold tabular-nums text-tinta">
          {statistik ? statistik.total : "—"}
        </dd>
      </div>
      <div className="flex items-baseline gap-2">
        <dt className="text-tinta-lembut">Aktif sekarang</dt>
        <dd className="font-semibold tabular-nums text-tinta">
          {statistik ? statistik.aktif : "—"}
        </dd>
      </div>
    </dl>
  );
}
