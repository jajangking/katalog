"use client";

import { useEffect, useState } from "react";

type Statistik = {
  total: number;
  aktif: number;
};

const JEDA_SEGAR_MS = 30_000;

export function StatistikPengunjung() {
  const [statistik, setStatistik] = useState<Statistik | null>(null);

  useEffect(() => {
    let dibatalkan = false;

    async function ambil() {
      try {
        const respons = await fetch("/api/pengunjung", {
          cache: "no-store",
        });
        if (!respons.ok) return;

        const data = (await respons.json()) as Partial<Statistik>;
        if (dibatalkan) return;

        setStatistik({
          total: typeof data.total === "number" ? data.total : 0,
          aktif: typeof data.aktif === "number" ? data.aktif : 0,
        });
      } catch {
        // Angka terakhir tetap tampil bila jaringan sedang bermasalah.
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
  }, []);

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
