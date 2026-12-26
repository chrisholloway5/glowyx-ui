import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "message-form-sent",
  title: "Message Form Sent",
  description: "The answer that takes the place of a Message Form.",
  exports: [
    "MessageFormSent",
    "MessageFormSentLabels",
    "MessageFormSentOwnProps",
    "MessageFormSentProps",
  ],
} as const satisfies Item;
