import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-appointment-view",
  title: "useAppointmentView",
  description: "Which day of an appointment picker is open, and the way to the first free one.",
} as const satisfies Item;
