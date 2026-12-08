"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { FormEvent } from "react";

export function FormMasukAdmin() {
  const idDasar = useId();
  const router = useRouter();
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState("");
  const [mengirim, setMengirim] = useState(false);

  async function masuk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalat("");
    setMengirim(true);

    try {
      const respons = await fetch("/api/admin/masuk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sandi }),
      });
      const data = (await respons.json().catch(() => ({}))) as {
        pesan?: string;
      };

      if (!respons.ok) {
        setGalat(data.pesan || "Gagal masuk. Coba lagi.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setGalat("Tidak bisa menghubungi server. Periksa koneksi.");
    } finally {
      setMengirim(false);
    }
  }

  return (
    <form noValidate onSubmit={masuk} className="mt-6">
      <label htmlFor={`${idDasar}-sandi`} className="block text-sm text-tinta">
        Password admin
      </label>
      <input
        id={`${idDasar}-sandi`}
        type="password"
        value={sandi}
        onChange={(event) => setSandi(event.target.value)}
        autoComplete="current-password"
        aria-invalid={Boolean(galat)}
        aria-describedby={galat ? `${idDasar}-galat` : undefined}
        className="mt-1 h-11 w-full rounded-sm border border-garis-kuat bg-permukaan px-3 text-base text-tinta"
      />
      {galat ? (
        <p
          id={`${idDasar}-galat`}
          role="alert"
          className="mt-2 rounded-sm border border-garis bg-permukaan p-3 text-sm text-peringatan"
        >
          {galat}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={mengirim || sandi.length === 0}
        className="mt-4 h-11 w-full rounded-sm bg-aksen px-4 text-sm text-white disabled:cursor-not-allowed disabled:bg-garis-kuat"
      >
        {mengirim ? "Memeriksa…" : "Masuk"}
      </button>
      <p className="mt-2 text-xs leading-relaxed text-tinta-lembut">
        Password diatur lewat ADMIN_PASSWORD di .env.local. Sesi berlaku 8 jam.
      </p>
    </form>
  );
}
