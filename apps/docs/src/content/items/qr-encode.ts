import type { Item } from "../item.ts";

const qrEncode = {
  kind: "lib",
  id: "qr-encode",
  title: "QR Encode",
  description: "Turns text into the squares of a QR code, with no package behind it.",
  exports: ["encodeQr", "EncodeQrOptions", "QrLevel", "QrMatrix"],
  size: {
    limit: 3_300,
    why: "It holds the whole standard: all 40 sizes with their tables, three ways to write text, error correction and the choice of a mask.",
  },
} as const satisfies Item;

export default qrEncode;
