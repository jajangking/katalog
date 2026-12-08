"use client";

import { useEffect } from "react";

const JEDA_DENYUT_MS = 30_000;

/** Mencatat kunjungan halaman publik tanpa mengganggu pemakaian katalog. */
export function PelacakPengunjung() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const { hostname } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return;
    }

    let dibatalkan = false;

    async function kirim() {
      try {
        await fetch("/api/pengunjung", {
          method: "POST",
          cache: "no-store",
          keepalive: true,
        });
      } catch {
        // Statistik bukan bagian inti katalog; kegagalan jaringan diabaikan.
      }
    }

    function kirimBilaTerlihat() {
      if (dibatalkan || document.visibilityState !== "visible") return;

      const path = window.location.pathname;
      // Halaman katalog punya pelacak sendiri yang sekaligus menampilkan angka.
      if (path === "/" || path.startsWith("/admin")) return;

      void kirim();
    }

    kirimBilaTerlihat();
    const interval = window.setInterval(kirimBilaTerlihat, JEDA_DENYUT_MS);
    document.addEventListener("visibilitychange", kirimBilaTerlihat);

    return () => {
      dibatalkan = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", kirimBilaTerlihat);
    };
  }, []);

  return null;
}
