import { NextResponse } from "next/server";
import {
  adminSiap,
  buatSesiAdmin,
  pakaiHttps,
  sandiAdminValid,
} from "@/lib/admin-auth";


const BATAS_COBA = 5;
const JENDELA_MS = 10 * 60 * 1000;

const percobaan = new Map<string, { jumlah: number; mulai: number }>();

function alamatPemanggil(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "lokal"
  );
}

export async function POST(request: Request) {
  if (!adminSiap()) {
    return NextResponse.json(
      {
        pesan:
          "ADMIN_PASSWORD belum diisi atau masih password contoh. Ubah .env.local lalu mulai ulang server.",
      },
      { status: 503 },
    );
  }

  const ip = alamatPemanggil(request);
  const sekarang = Date.now();
  const catatan = percobaan.get(ip);

  if (catatan && sekarang - catatan.mulai < JENDELA_MS) {
    if (catatan.jumlah >= BATAS_COBA) {
      const sisaDetik = Math.ceil(
        (JENDELA_MS - (sekarang - catatan.mulai)) / 1000,
      );
      return NextResponse.json(
        {
          pesan: `Terlalu banyak percobaan. Coba lagi dalam ${sisaDetik} detik.`,
        },
        { status: 429, headers: { "Retry-After": String(sisaDetik) } },
      );
    }
  } else {
    percobaan.set(ip, { jumlah: 0, mulai: sekarang });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { pesan: "Password tidak terbaca." },
      { status: 400 },
    );
  }

  const sandi =
    input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>).sandi
      : undefined;

  if (typeof sandi !== "string" || !sandiAdminValid(sandi)) {
    const aktif = percobaan.get(ip) ?? { jumlah: 0, mulai: sekarang };
    percobaan.set(ip, {
      jumlah: aktif.jumlah + 1,
      mulai: aktif.mulai,
    });
    return NextResponse.json(
      { pesan: "Password admin salah." },
      { status: 401 },
    );
  }

  percobaan.delete(ip);
  await buatSesiAdmin(pakaiHttps(request));
  return NextResponse.json({ ok: true });
}
