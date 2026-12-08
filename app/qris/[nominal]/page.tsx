import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import QRCode from "qrcode";
import { formatRupiah } from "@/lib/produk";
import { payloadQrisDinamis } from "@/lib/qris";

export const metadata: Metadata = {
  title: "QRIS pembayaran",
  description:
    "Kode QRIS resmi ELECTRICITY - ART dengan nominal pesanan yang bisa dipindai kapan saja.",
  robots: { index: false, follow: false },
};

export default function Page({
  params,
}: {
  params: Promise<{ nominal: string }>;
}) {
  return (
    <div className="mx-auto max-w-xl">
      <Link
        href="/"
        className="text-sm text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
      >
        Kembali ke katalog
      </Link>

      <Suspense
        fallback={
          <p className="mt-4 text-sm text-tinta-lembut">
            Menyiapkan kode QRIS...
          </p>
        }
      >
        <IsiQris params={params} />
      </Suspense>
    </div>
  );
}

async function IsiQris({ params }: { params: Promise<{ nominal: string }> }) {
  const { nominal } = await params;
  const nilai = Number(nominal);

  if (!/^\d{1,12}$/.test(nominal) || !Number.isSafeInteger(nilai) || nilai <= 0) {
    notFound();
  }

  const svg = await QRCode.toString(payloadQrisDinamis(nilai), {
    type: "svg",
    margin: 2,
    width: 560,
    color: { dark: "#171b18", light: "#fffdf9" },
  });

  return (
    <>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-tinta sm:text-3xl">
        QRIS pembayaran
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-tinta-lembut">
        Nominal sudah tertanam di kode QR. Pindai dengan aplikasi pembayaran,
        lalu periksa nama merchant sebelum membayar.
      </p>

      <div className="mt-6 rounded-sm border border-garis bg-permukaan p-4 text-center sm:p-6">
        <div
          className="mx-auto w-full max-w-[320px] [&>svg]:h-auto [&>svg]:w-full"
          // SVG dibuat di server dari payload QRIS, bukan masukan pengguna.
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="mt-3 text-xl font-semibold tabular-nums text-tinta">
          {formatRupiah(nilai)}
        </p>
        <p className="mt-1 text-xs text-tinta-lembut">
          Halaman ini bisa dibuka dan dipindai kapan saja.
        </p>
      </div>

      <div className="mt-4 rounded-sm border border-garis bg-permukaan p-4 text-sm leading-relaxed">
        <p className="font-mono text-[11px] uppercase tracking-widest text-aksen">
          QRIS resmi
        </p>
        <dl className="mt-2 space-y-1 text-tinta-lembut">
          <div className="flex justify-between gap-4">
            <dt>Atas nama</dt>
            <dd className="text-right font-medium text-tinta">
              ELECTRICITY - ART
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>NMID</dt>
            <dd className="text-right tabular-nums text-tinta">
              ID1026497510309
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Kode merchant</dt>
            <dd className="text-right text-tinta">A01</dd>
          </div>
        </dl>
        <p className="mt-3 border-t border-garis pt-3 text-tinta">
          Resmi hanya jika data di atas tertera. QRIS lain yang mengatasnamakan
          toko ini adalah palsu.
        </p>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-tinta-lembut">
        Jangan bagikan tautan ini ke pihak yang tidak berkepentingan.
      </p>
    </>
  );
}
