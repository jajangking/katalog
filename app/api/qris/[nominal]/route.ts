import QRCode from "qrcode";
import { payloadQrisDinamis } from "@/lib/qris";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ nominal: string }> },
) {
  const { nominal } = await params;
  const nilai = Number(nominal);

  if (!/^\d{1,12}$/.test(nominal) || !Number.isSafeInteger(nilai) || nilai <= 0) {
    return new Response("Nominal tidak valid.", { status: 400 });
  }

  const png = await QRCode.toBuffer(payloadQrisDinamis(nilai), {
    type: "png",
    width: 640,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#171b18ff", light: "#fffdf9ff" },
  });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
