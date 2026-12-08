import type { Metadata } from "next";
import { PanelAdmin } from "@/components/admin/panel-admin";

export const metadata: Metadata = {
  title: "Panel admin",
  description: "Kelola barang, stok, dan pesanan katalog.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PanelAdmin />;
}
