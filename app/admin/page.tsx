import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PanelAdmin } from "@/components/admin/panel-admin";
import { adminTerautentikasi } from "@/lib/admin-auth";

export const metadata: Metadata = {
  title: "Panel admin",
  description: "Kelola barang, stok, dan pesanan katalog.",
  robots: { index: false, follow: false },
};

// Halaman ini butuh sesi admin sebelum apa pun dirender; tidak ada shell statis
// yang berguna, jadi biarkan route ini menunggu pengecekan sesi di server.
export const instant = false;

export default async function Page() {
  await connection();

  if (!(await adminTerautentikasi())) {
    redirect("/admin/masuk");
  }

  return <PanelAdmin />;
}
