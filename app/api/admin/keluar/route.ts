import { NextResponse } from "next/server";
import { hapusSesiAdmin } from "@/lib/admin-auth";


export async function POST() {
  await hapusSesiAdmin();
  return NextResponse.json({ ok: true });
}
