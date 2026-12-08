import "server-only";

import { revalidateTag } from "next/cache";

export const TAG_KATALOG = "katalog";

/** Data katalog publik disimpan di cache; panggil ini setiap stok/barang berubah. */
export function segarkanKatalog() {
  revalidateTag(TAG_KATALOG, { expire: 10 });
}
