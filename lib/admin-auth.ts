import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const NAMA_COOKIE = "katalog_admin";
const UMUR_DETIK = 8 * 60 * 60;
const SANDI_CONTOH = "ganti-password-ini";

function kunciTanda() {
  const sandi = process.env.ADMIN_PASSWORD;
  if (!sandi || sandi === SANDI_CONTOH) return null;
  return createHash("sha256").update(`katalog-admin:${sandi}`).digest();
}

export function adminSiap() {
  return kunciTanda() !== null;
}

export function sandiAdminValid(input: string) {
  const sandi = process.env.ADMIN_PASSWORD;
  if (!sandi || sandi === SANDI_CONTOH) return false;

  const a = Buffer.from(input, "utf8");
  const b = Buffer.from(sandi, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

function tanda(exp: number, kunci: Buffer) {
  return createHmac("sha256", kunci)
    .update(`v1.${exp}`)
    .digest("base64url");
}

export async function buatSesiAdmin(secure: boolean) {
  const kunci = kunciTanda();
  if (!kunci) {
    throw new Error("ADMIN_PASSWORD belum diisi atau masih password contoh.");
  }

  const exp = Math.floor(Date.now() / 1000) + UMUR_DETIK;
  const nilai = `v1.${exp}.${tanda(exp, kunci)}`;
  const jar = await cookies();
  jar.set(NAMA_COOKIE, nilai, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: UMUR_DETIK,
  });
}

export async function hapusSesiAdmin() {
  const jar = await cookies();
  jar.delete(NAMA_COOKIE);
}

export async function adminTerautentikasi() {
  const kunci = kunciTanda();
  if (!kunci) return false;

  const nilai = (await cookies()).get(NAMA_COOKIE)?.value;
  if (!nilai) return false;

  const [versi, expStr, sig] = nilai.split(".");
  if (versi !== "v1" || !expStr || !sig) return false;

  const exp = Number(expStr);
  if (!Number.isSafeInteger(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const harap = tanda(exp, kunci);
  const a = Buffer.from(sig, "base64url");
  const b = Buffer.from(harap, "base64url");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Tolak permintaan lintas situs yang membawa cookie admin. */
export function asalPermintaanSah(request: Request) {
  const asal = request.headers.get("origin");
  if (!asal) return true;

  try {
    return new URL(asal).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export function pakaiHttps(request: Request) {
  return (
    new URL(request.url).protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https"
  );
}
