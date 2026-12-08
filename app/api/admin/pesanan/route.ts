import { NextResponse } from "next/server";
import { adminSah } from "@/lib/admin-guard";
import { databaseSiap } from "@/lib/api-bantu";
import {
  ambilSemuaPesanan,
  GalatPesanan,
} from "@/lib/data/pesanan-server";


export async function GET(request: Request) {
  const salah = await adminSah(request);
  if (salah) return salah;

  const dbBelumSiap = databaseSiap();
  if (dbBelumSiap) return dbBelumSiap;

  try {
    const daftar = await ambilSemuaPesanan();
    return NextResponse.json({ daftar });
  } catch (error) {
    if (error instanceof GalatPesanan) {
      return NextResponse.json(
        { pesan: error.message },
        { status: error.status },
      );
    }
    console.error("Gagal memuat pesanan admin:", error);
    return NextResponse.json(
      { pesan: "Pesanan gagal dimuat." },
      { status: 500 },
    );
  }
}
