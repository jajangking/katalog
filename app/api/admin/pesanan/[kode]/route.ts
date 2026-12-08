import { NextResponse } from "next/server";
import { adminSah } from "@/lib/admin-guard";
import { databaseSiap } from "@/lib/api-bantu";
import {
  GalatPesanan,
  ubahStatusPesanan,
} from "@/lib/data/pesanan-server";


export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ kode: string }> },
) {
  const salah = await adminSah(request);
  if (salah) return salah;

  const dbBelumSiap = databaseSiap();
  if (dbBelumSiap) return dbBelumSiap;

  const { kode } = await params;

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { pesan: "Status tidak terbaca." },
      { status: 400 },
    );
  }

  const status =
    input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>).status
      : undefined;

  try {
    await ubahStatusPesanan(kode, status);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof GalatPesanan) {
      return NextResponse.json(
        { pesan: error.message },
        { status: error.status },
      );
    }
    console.error("Gagal mengubah status pesanan:", error);
    return NextResponse.json(
      { pesan: "Status pesanan gagal diubah." },
      { status: 500 },
    );
  }
}
