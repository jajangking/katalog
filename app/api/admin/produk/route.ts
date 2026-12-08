import { NextResponse } from "next/server";
import { adminSah } from "@/lib/admin-guard";
import { databaseSiap } from "@/lib/api-bantu";
import {
  ambilProdukAdminRingkas,
  buatProdukDariInput,
  GalatProduk,
} from "@/lib/data/produk-server";


export async function GET(request: Request) {
  const salah = await adminSah(request);
  if (salah) return salah;

  const dbBelumSiap = databaseSiap();
  if (dbBelumSiap) return dbBelumSiap;

  try {
    const produk = await ambilProdukAdminRingkas();
    return NextResponse.json({ produk });
  } catch (error) {
    console.error("Gagal memuat barang admin:", error);
    return NextResponse.json(
      { pesan: "Barang gagal dimuat." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const salah = await adminSah(request);
  if (salah) return salah;

  const dbBelumSiap = databaseSiap();
  if (dbBelumSiap) return dbBelumSiap;

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { pesan: "Data barang tidak terbaca." },
      { status: 400 },
    );
  }

  try {
    const produk = await buatProdukDariInput(input);
    return NextResponse.json({ produk }, { status: 201 });
  } catch (error) {
    if (error instanceof GalatProduk) {
      return NextResponse.json(
        { pesan: error.message },
        { status: error.status },
      );
    }
    console.error("Gagal menambah barang:", error);
    return NextResponse.json(
      { pesan: "Barang gagal disimpan." },
      { status: 500 },
    );
  }
}
