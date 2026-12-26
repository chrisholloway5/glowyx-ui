import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "barcode-encode",
  title: "Barcode Encode",
  description: "Turns a number or a text into the bars of six kinds of barcode.",
  exports: ["BarcodeFormat", "EncodedBarcode", "checkDigit", "encodeBarcode"],
} as const satisfies Item;
