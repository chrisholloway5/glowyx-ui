import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "qr-code-refresh",
  title: "QR Code Refresh",
  description: "The button over an expired QR code, which hands the focus to the new one.",
} as const satisfies Item;
