"use client";

import { useEffect, useId, useRef } from "react";

type Props = {
  terbuka: boolean;
  nama: string;
  foto: string[];
  indeks: number;
  onIndeks: (indeks: number) => void;
  onTutup: () => void;
};

export function PratinjauFoto({
  terbuka,
  nama,
  foto,
  indeks,
  onIndeks,
  onTutup,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const idJudul = useId();
  const jumlah = foto.length;
  const indeksAman =
    jumlah > 0 ? Math.min(Math.max(indeks, 0), jumlah - 1) : 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (terbuka && jumlah > 0 && !dialog.open) {
      dialog.showModal();
    } else if ((!terbuka || jumlah === 0) && dialog.open) {
      dialog.close();
    }
  }, [terbuka, jumlah]);

  useEffect(() => {
    if (!terbuka || jumlah === 0) return;

    const sebelumnya = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = sebelumnya;
    };
  }, [terbuka, jumlah]);

  function tutup() {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    onTutup();
  }

  function geser(arah: 1 | -1) {
    if (jumlah < 2) return;
    onIndeks((indeksAman + arah + jumlah) % jumlah);
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onTutup}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;

        const kotak = event.currentTarget.getBoundingClientRect();
        const diLuar =
          event.clientX < kotak.left ||
          event.clientX > kotak.right ||
          event.clientY < kotak.top ||
          event.clientY > kotak.bottom;
        if (diLuar) tutup();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          geser(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          geser(1);
        }
      }}
      aria-labelledby={idJudul}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto rounded-sm border border-garis bg-permukaan p-0 text-tinta backdrop:bg-tinta/70"
    >
      {terbuka && jumlah > 0 ? (
        <div className="relative">
          <div className="flex items-start justify-between gap-3 border-b border-garis px-4 py-3 pr-16">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-widest text-aksen">
                Pratinjau foto
              </p>
              <h2
                id={idJudul}
                className="mt-0.5 break-words text-sm font-semibold text-tinta sm:text-base"
              >
                {nama}
              </h2>
            </div>
            <span className="flex-none pt-1 text-xs tabular-nums text-tinta-lembut">
              {indeksAman + 1} / {jumlah}
            </span>
          </div>

          <button
            type="button"
            onClick={tutup}
            aria-label="Tutup pratinjau foto"
            className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-sm border border-garis bg-permukaan text-xl leading-none text-tinta hover:border-aksen"
          >
            ×
          </button>

          <div className="flex items-center justify-center bg-tinta/5 p-3 sm:p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- foto tersimpan sebagai data URI base64 */}
            <img
              src={foto[indeksAman]}
              alt={`Foto ${indeksAman + 1} ${nama}`}
              className="max-h-[68dvh] w-auto max-w-full rounded-sm object-contain"
            />
          </div>

          {jumlah > 1 ? (
            <div className="flex flex-wrap items-center justify-center gap-2 border-t border-garis p-3">
              {foto.map((src, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => onIndeks(index)}
                  aria-pressed={index === indeksAman}
                  aria-label={`Lihat foto ${index + 1}`}
                  className={`h-16 w-20 overflow-hidden rounded-sm border ${
                    index === indeksAman
                      ? "border-aksen"
                      : "border-garis hover:border-garis-kuat"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- foto tersimpan sebagai data URI base64 */}
                  <img
                    src={src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
