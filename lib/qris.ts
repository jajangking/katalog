// Payload QRIS statis milik merchant, hasil ekstraksi dari public/qris.jpg.
// Tag 01 bernilai "11" (statis) dan tidak memuat nominal.
const QRIS_STATIS =
  "00020101021126610016ID.CO.SHOPEE.WWW01189360091800228567680208228567680303UMI51440014ID.CO.QRIS.WWW0215ID10264975103090303UMI5204597153033605802ID5911Electricity6006BEKASI61051711662070703A016304B741";

type Elemen = { tag: string; nilai: string };

function urai(payload: string): Elemen[] {
  const hasil: Elemen[] = [];
  let posisi = 0;

  while (posisi < payload.length) {
    const tag = payload.slice(posisi, posisi + 2);
    const panjang = Number(payload.slice(posisi + 2, posisi + 4));
    const nilai = payload.slice(posisi + 4, posisi + 4 + panjang);

    if (!/^\d{2}$/.test(tag) || !Number.isInteger(panjang) || nilai.length !== panjang) {
      throw new Error("Payload QRIS tidak valid.");
    }

    hasil.push({ tag, nilai });
    posisi += 4 + panjang;
  }

  return hasil;
}

function rangkai(elemen: Elemen[]): string {
  return elemen
    .map(({ tag, nilai }) => `${tag}${String(nilai.length).padStart(2, "0")}${nilai}`)
    .join("");
}

// CRC-16/CCITT-FALSE, sesuai spesifikasi EMVCo untuk tag 63.
function crc16(payload: string): string {
  let crc = 0xffff;

  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Mengubah QRIS statis menjadi QRIS dinamis dengan nominal tertentu.
 * Tag 01 diubah ke "12" dan tag 54 diisi nominal (tanpa desimal untuk IDR).
 * CRC (tag 63) dihitung ulang.
 */
export function payloadQrisDinamis(nominal: number): string {
  const nilaiNominal = Math.round(nominal);
  if (!Number.isFinite(nilaiNominal) || nilaiNominal <= 0) {
    throw new Error("Nominal harus lebih dari nol.");
  }

  const elemen = urai(QRIS_STATIS).filter(({ tag }) => tag !== "63");
  const peta = new Map(elemen.map((item) => [item.tag, item]));

  peta.set("01", { tag: "01", nilai: "12" });
  peta.set("54", { tag: "54", nilai: String(nilaiNominal) });

  const urut = [...peta.values()].sort((a, b) => Number(a.tag) - Number(b.tag));
  const tanpaCrc = `${rangkai(urut)}6304`;

  return `${tanpaCrc}${crc16(tanpaCrc)}`;
}
