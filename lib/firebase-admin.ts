import "server-only";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import path from "node:path";

type ServiceAccountJson = {
  project_id?: string;
  client_email?: string;
  private_key?: string;
  projectId?: string;
  clientEmail?: string;
  privateKey?: string;
};

let koneksi: Firestore | null = null;

function kredensial() {
  const mentah = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (mentah) {
    const teks = mentah.startsWith("{")
      ? mentah
      : Buffer.from(mentah, "base64").toString("utf8");

    let data: ServiceAccountJson;
    try {
      data = JSON.parse(teks) as ServiceAccountJson;
    } catch {
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT_JSON bukan JSON atau base64 yang valid.",
      );
    }

    const projectId = data.projectId ?? data.project_id;
    const clientEmail = data.clientEmail ?? data.client_email;
    const privateKey = data.privateKey ?? data.private_key;

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT_JSON tidak lengkap: butuh project_id, client_email, dan private_key.",
      );
    }

    return cert({ projectId, clientEmail, privateKey });
  }

  const jalur = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!jalur) {
    throw new Error(
      "Isi FIREBASE_SERVICE_ACCOUNT_JSON (JSON/base64) atau FIREBASE_SERVICE_ACCOUNT_PATH.",
    );
  }

  const absolut = path.isAbsolute(jalur)
    ? jalur
    : path.join(process.cwd(), jalur);

  return cert(absolut);
}

export function firebaseSiap() {
  return Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
      process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
  );
}

export function db(): Firestore {
  if (koneksi) return koneksi;

  if (!firebaseSiap()) {
    throw new Error(
      "Database belum dikonfigurasi. Isi environment Firebase lalu mulai ulang server.",
    );
  }

  if (getApps().length === 0) {
    initializeApp({ credential: kredensial() });
  }

  koneksi = getFirestore();
  return koneksi;
}

export const KOLEKSI_PRODUK = "katalog_produk";
export const KOLEKSI_PESANAN = "katalog_pesanan";
export const KOLEKSI_STATISTIK = "katalog_statistik";
