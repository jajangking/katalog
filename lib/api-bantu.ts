import "server-only";

import { NextResponse } from "next/server";
import { firebaseSiap } from "@/lib/firebase-admin";

/** Mengembalikan respons 503 bila kredensial Firebase belum siap. */
export function databaseSiap() {
  if (firebaseSiap()) return null;
  return NextResponse.json(
    {
      pesan:
        "Database belum dikonfigurasi. Isi environment Firebase (JSON atau path service account), lalu mulai ulang server.",
    },
    { status: 503 },
  );
}
