export const NOMOR_WHATSAPP = "6285559122188";
export const NOMOR_WHATSAPP_TAMPIL = "0855-5912-2188";

/** Membuat tautan wa.me dengan pesan yang sudah di-encode. */
export function tautanWhatsapp(pesan: string) {
  return `https://wa.me/${NOMOR_WHATSAPP}?text=${encodeURIComponent(pesan)}`;
}

/** Tautan WhatsApp ke nomor pelanggan (dipakai panel admin). */
export function tautanWhatsappNomor(nomor: string, pesan: string) {
  const digit = nomor.replace(/\D/g, "");
  const internasional = digit.startsWith("0") ? `62${digit.slice(1)}` : digit;
  return `https://wa.me/${internasional}?text=${encodeURIComponent(pesan)}`;
}
