import "server-only";

import { NextResponse } from "next/server";
import { adminTerautentikasi, asalPermintaanSah } from "@/lib/admin-auth";

/** Mengembalikan respons bila sesi admin tidak sah, atau null bila boleh lanjut. */
export async function adminSah(request: Request) {
  if (!(await adminTerautentikasi())) {
    return NextResponse.json(
      { pesan: "Sesi admin berakhir. Masuk lagi." },
      { status: 401 },
    );
  }

  if (!asalPermintaanSah(request)) {
    return NextResponse.json(
      { pesan: "Permintaan ditolak karena asal tidak dikenal." },
      { status: 403 },
    );
  }

  return null;
}
