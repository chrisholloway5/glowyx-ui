import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "phone-number",
  title: "Phone Number",
  description: "Reads a phone number in any form people write it, and writes it in one.",
  exports: [
    "parsePhone",
    "formatPhoneNumber",
    "isPossiblePhone",
    "PhoneNumber",
    "FormatPhoneOptions",
  ],
  size: {
    limit: 3500,
    why: "It holds the length and the home prefix of the numbers behind each of the world's 205 calling codes.",
  },
} as const satisfies Item;
