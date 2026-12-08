export function normalisasiTelepon(nilai: string) {
  const digit = nilai.replace(/\D/g, "");
  return digit.startsWith("62") ? `0${digit.slice(2)}` : digit;
}

export function teleponValid(nilai: string) {
  return /^08\d{8,12}$/.test(normalisasiTelepon(nilai));
}
