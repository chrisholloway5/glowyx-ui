import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "appointment-days",
  title: "Appointment Days",
  description: "On which days free times fall, and which moments a month of them asks for.",
} as const satisfies Item;
