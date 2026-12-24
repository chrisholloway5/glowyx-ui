import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "passkey-json",
  title: "Passkey JSON",
  description: "Turns passkey options and answers from JSON to buffers and back, for usePasskey.",
} as const satisfies Item;
