import type { Item } from "../item.ts";

const transferCode = {
  kind: "lib",
  id: "transfer-code",
  title: "Transfer Code",
  description: "Writes the text of the QR code that fills in a euro transfer in a banking app.",
  exports: ["transferCode", "TransferCodeOptions"],
} as const satisfies Item;

export default transferCode;
