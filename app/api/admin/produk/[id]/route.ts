import { NextResponse } from "next/server";
import { adminSah } from "@/lib/admin-guard";
import { databaseSiap } from "@/lib/api-bantu";
import {
  ambilProdukByIdAdmin,
  GalatProduk,
  hapusProdukServer,
  ubahProdukDariInput,
  ubahStokServer,
} from "@/lib/data/produk-server";


export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const salah = await adminSah(request);
  if (salah) return salah;

  const dbBelumSiap = databaseSiap();
  if (dbBelumSiap) return dbBelumSiap;

  const { id } = await params;

  try {
    const produk = await ambilProdukByIdAdmin(id);
    return NextResponse.json({ produk });
  } catch (error) {
    if (error instanceof GalatProduk) {
      return NextResponse.json(
        { pesan: error.message },
        { status: error.status },
      );
    }
    console.error("Gagal memuat barang:", error);
    return NextResponse.json(
      { pesan: "Barang gagal dimuat." },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const salah = await adminSah(request);
  if (salah) return salah;

  const dbBelumSiap = databaseSiap();
  if (dbBelumSiap) return dbBelumSiap;

  const { id } = await params;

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
    if (
      input &&
      typeof input === "object" &&
      !Array.isArray(input) &&
      Object.keys(input).length === 1 &&
      "stok" in input
    ) {
      const stok = Number((input as Record<string, unknown>).stok);
      await ubahStokServer(id, stok);
      return NextResponse.json({ ok: true });
    }

    const produk = await ubahProdukDariInput(id, input);
    return NextResponse.json({ produk });
  } catch (error) {
    if (error instanceof GalatProduk) {
      return NextResponse.json(
        { pesan: error.message },
        { status: error.status },
      );
    }
    console.error("Gagal mengubah barang:", error);
    return NextResponse.json(
      { pesan: "Barang gagal diubah." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const salah = await adminSah(request);
  if (salah) return salah;

  const dbBelumSiap = databaseSiap();
  if (dbBelumSiap) return dbBelumSiap;

  const { id } = await params;

  try {
    await hapusProdukServer(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof GalatProduk) {
      return NextResponse.json(
        { pesan: error.message },
        { status: error.status },
      );
    }
    console.error("Gagal menghapus barang:", error);
    return NextResponse.json(
      { pesan: "Barang gagal dihapus." },
      { status: 500 },
    );
  }
}
