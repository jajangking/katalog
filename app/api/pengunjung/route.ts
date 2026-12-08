import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { adminSah } from "@/lib/admin-guard";
import { pakaiHttps } from "@/lib/admin-auth";
import { db, firebaseSiap, KOLEKSI_STATISTIK } from "@/lib/firebase-admin";

const NAMA_COOKIE = "katalog_pengunjung";
const UMUR_COOKIE_DETIK = 60 * 60 * 24 * 365;
const JENDELA_AKTIF_MS = 2 * 60 * 1000;
const DOK_STATISTIK = "pengunjung";

type IsiStatistik = {
  total?: unknown;
  aktif?: unknown;
};

function bacaTotal(nilai: unknown) {
  return typeof nilai === "number" &&
    Number.isInteger(nilai) &&
    nilai >= 0
    ? nilai
    : 0;
}

function bacaAktif(nilai: unknown, sekarang: number) {
  const hasil: Record<string, number> = {};
  if (!nilai || typeof nilai !== "object" || Array.isArray(nilai)) {
    return hasil;
  }

  for (const [id, waktu] of Object.entries(
    nilai as Record<string, unknown>,
  )) {
    if (typeof waktu !== "number" || !Number.isFinite(waktu)) continue;
    if (sekarang - waktu > JENDELA_AKTIF_MS) continue;
    hasil[id] = waktu;
  }
  return hasil;
}

function ringkasan(isi: IsiStatistik, sekarang: number) {
  return {
    total: bacaTotal(isi.total),
    aktif: Object.keys(bacaAktif(isi.aktif, sekarang)).length,
  };
}

/** Statistik hanya untuk panel admin. */
export async function GET(request: Request) {
  const salah = await adminSah(request);
  if (salah) return salah;

  if (!firebaseSiap()) {
    return NextResponse.json({ total: 0, aktif: 0 });
  }

  try {
    const dok = await db()
      .collection(KOLEKSI_STATISTIK)
      .doc(DOK_STATISTIK)
      .get();
    const isi = dok.exists ? (dok.data() as IsiStatistik) : {};
    return NextResponse.json(ringkasan(isi, Date.now()));
  } catch (error) {
    console.error("Gagal membaca statistik pengunjung:", error);
    return NextResponse.json(
      { pesan: "Statistik pengunjung gagal dimuat." },
      { status: 500 },
    );
  }
}

/**
 * Denyut pengunjung dari halaman publik. Cookie acak dipakai sebagai identitas
 * unik; total hanya bertambah saat cookie itu pertama kali dibuat.
 */
export async function POST(request: Request) {
  if (!firebaseSiap()) {
    return NextResponse.json({ total: 0, aktif: 0 });
  }

  const jar = await cookies();
  let id = jar.get(NAMA_COOKIE)?.value;
  const baru = !id;

  if (!id) {
    id = randomUUID();
    jar.set(NAMA_COOKIE, id, {
      httpOnly: true,
      sameSite: "lax",
      secure: pakaiHttps(request),
      path: "/",
      maxAge: UMUR_COOKIE_DETIK,
    });
  }

  const sekarang = Date.now();
  const idPengunjung = id;

  try {
    const statistik = await db().runTransaction(async (tx) => {
      const ref = db()
        .collection(KOLEKSI_STATISTIK)
        .doc(DOK_STATISTIK);
      const dok = await tx.get(ref);
      const isi = dok.exists ? (dok.data() as IsiStatistik) : {};
      const aktif = bacaAktif(isi.aktif, sekarang);
      aktif[idPengunjung] = sekarang;

      const total = bacaTotal(isi.total) + (baru ? 1 : 0);
      tx.set(ref, {
        total,
        aktif,
        diperbaruiPada: new Date(sekarang).toISOString(),
      });

      return { total, aktif: Object.keys(aktif).length };
    });

    return NextResponse.json(statistik);
  } catch (error) {
    console.error("Gagal mencatat pengunjung:", error);
    return NextResponse.json(
      { pesan: "Kunjungan gagal dicatat." },
      { status: 500 },
    );
  }
}
