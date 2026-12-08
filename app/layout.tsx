import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { PelacakPengunjung } from "@/components/pelacak-pengunjung";
import { NOMOR_WHATSAPP, NOMOR_WHATSAPP_TAMPIL } from "@/lib/toko";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Katalog",
  description:
    "Katalog barang dengan pencarian, filter kategori, dan pemesanan langsung.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <PelacakPengunjung />
        <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 sm:px-6 lg:px-8">
          <header className="flex items-baseline justify-between gap-4 border-b border-garis py-4 sm:py-5">
            <Link
              href="/"
              className="font-mono text-xs uppercase tracking-[0.2em] text-tinta"
            >
              Katalog
            </Link>
            <nav className="flex items-center gap-4">
              <Link
                href="/keranjang"
                className="font-mono text-xs uppercase tracking-[0.1em] text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:text-tinta hover:decoration-aksen"
              >
                Keranjang
              </Link>
              <Link
                href="/pesanan"
                className="font-mono text-xs uppercase tracking-[0.1em] text-tinta-lembut underline decoration-garis-kuat underline-offset-4 hover:text-tinta hover:decoration-aksen"
              >
                Pesanan saya
              </Link>
            </nav>
          </header>

          <main className="flex-1 py-6 sm:py-12">{children}</main>

          <footer className="border-t border-garis py-5">
            <p className="text-sm text-tinta">
              ELECTRICITY - ART ·{" "}
              <a
                href={`https://wa.me/${NOMOR_WHATSAPP}`}
                className="tabular-nums underline decoration-garis-kuat underline-offset-4 hover:decoration-aksen"
              >
                WhatsApp {NOMOR_WHATSAPP_TAMPIL}
              </a>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-tinta-lembut">
              QRIS resmi hanya atas nama ELECTRICITY - ART, NMID
              ID1026497510309, kode merchant A01. QRIS selain itu palsu.
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
