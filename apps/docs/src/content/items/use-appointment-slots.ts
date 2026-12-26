import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-appointment-slots",
  title: "useAppointmentSlots",
  description: "Loads the free times of an appointment by the month, and keeps those it has.",
} as const satisfies Item;
