export function PanelGalat({ pesan }: { pesan?: string }) {
  return (
    <div className="mt-6 rounded-sm border border-garis bg-permukaan p-4">
      <p role="alert" className="text-sm text-peringatan">
        {pesan ?? "Data gagal dimuat. Periksa koneksi lalu muat ulang halaman."}
      </p>
    </div>
  );
}
