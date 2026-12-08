import { NextResponse } from "next/server";
import { adminSah } from "@/lib/admin-guard";
import { databaseSiap } from "@/lib/api-bantu";
import { GalatProduk, isiContohServer } from "@/lib/data/produk-server";


export async function POST(request: Request) {
  const salah = await adminSah(request);
  if (salah) return salah;

  const dbBelumSiap = databaseSiap();
  if (dbBelumSiap) return dbBelumSiap;

  try {
    const jumlah = await isiContohServer();
    return NextResponse.json({
      jumlah,
      pesan: `${jumlah} barang contoh dimuat.`,
    });
  } catch (error) {
    if (error instanceof GalatProduk) {
      return NextResponse.json(
        { pesan: error.message },
        { status: error.status },
      );
    }
    console.error("Gagal memuat barang contoh:", error);
    return NextResponse.json(
      { pesan: "Barang contoh gagal dimuat." },
      { status: 500 },
    );
  }
}
