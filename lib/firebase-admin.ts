import "server-only";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import path from "node:path";

let koneksi: Firestore | null = null;

function jalurServiceAccount() {
  const jalur = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!jalur) {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_PATH belum diisi. Salin .env.example ke .env.local.",
    );
  }

  return path.isAbsolute(jalur) ? jalur : path.join(process.cwd(), jalur);
}

export function firebaseSiap() {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
}

export function db(): Firestore {
  if (koneksi) return koneksi;

  if (!firebaseSiap()) {
    throw new Error(
      "Database belum dikonfigurasi. Isi FIREBASE_SERVICE_ACCOUNT_PATH di .env.local.",
    );
  }

  if (getApps().length === 0) {
    initializeApp({ credential: cert(jalurServiceAccount()) });
  }

  koneksi = getFirestore();
  return koneksi;
}

export const KOLEKSI_PRODUK = "katalog_produk";
export const KOLEKSI_PESANAN = "katalog_pesanan";
