import type { Metadata } from "next";
import Link from "next/link";
import { FormMasukAdmin } from "@/components/admin/form-masuk";

export const metadata: Metadata = {
  title: "Masuk admin",
  description: "Masuk untuk mengelola barang dan pesanan.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-md">
      <Link
        href="/"
        className="text-sm text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
      >
        Kembali ke katalog
      </Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-tinta sm:text-3xl">
        Masuk admin
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-tinta-lembut">
        Panel ini dipakai untuk mengubah stok, menambah barang, dan memperbarui
        status pesanan.
      </p>

      <FormMasukAdmin />
    </div>
  );
}
