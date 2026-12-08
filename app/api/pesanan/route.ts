import { NextResponse } from "next/server";
import {
  ambilPesananByTelepon,
  buatPesananServer,
  GalatPesanan,
} from "@/lib/data/pesanan-server";


export async function POST(request: Request) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { pesan: "Isi pesanan tidak terbaca." },
      { status: 400 },
    );
  }

  try {
    const pesanan = await buatPesananServer(input);
    return NextResponse.json({ pesanan }, { status: 201 });
  } catch (error) {
    if (error instanceof GalatPesanan) {
      return NextResponse.json(
        { pesan: error.message, kekurangan: error.kekurangan },
        { status: error.status },
      );
    }
    console.error("Gagal membuat pesanan:", error);
    return NextResponse.json(
      { pesan: "Pesanan gagal dibuat. Coba lagi." },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const telepon = new URL(request.url).searchParams.get("telepon") ?? "";

  try {
    const daftar = await ambilPesananByTelepon(telepon);
    return NextResponse.json({ daftar });
  } catch (error) {
    if (error instanceof GalatPesanan) {
      return NextResponse.json(
        { pesan: error.message },
        { status: error.status },
      );
    }
    console.error("Gagal memuat pesanan:", error);
    return NextResponse.json(
      { pesan: "Pesanan gagal dimuat. Coba lagi." },
      { status: 500 },
    );
  }
}
