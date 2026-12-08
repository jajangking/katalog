import { NextResponse } from "next/server";
import {
  batalkanPesananPelanggan,
  GalatPesanan,
} from "@/lib/data/pesanan-server";


export async function POST(
  request: Request,
  { params }: { params: Promise<{ kode: string }> },
) {
  const { kode } = await params;

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { pesan: "Data pembatalan tidak terbaca." },
      { status: 400 },
    );
  }

  try {
    const telepon =
      input && typeof input === "object" && !Array.isArray(input)
        ? (input as Record<string, unknown>).telepon
        : undefined;

    await batalkanPesananPelanggan(kode, telepon);
    return NextResponse.json({
      pesan: "Pesanan dibatalkan dan stok dikembalikan.",
    });
  } catch (error) {
    if (error instanceof GalatPesanan) {
      return NextResponse.json(
        { pesan: error.message },
        { status: error.status },
      );
    }
    console.error("Gagal membatalkan pesanan:", error);
    return NextResponse.json(
      { pesan: "Pesanan gagal dibatalkan. Coba lagi." },
      { status: 500 },
    );
  }
}
