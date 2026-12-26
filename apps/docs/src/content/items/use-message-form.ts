import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-message-form",
  title: "useMessageForm",
  description: "One message under way at a time, and what a server said to it.",
  exports: [
    "useMessageForm",
    "MessageFormAnswer",
    "MessageFormSend",
    "MessageFormState",
    "MessageFormStatus",
    "MessageFormValues",
    "UseMessageFormOptions",
    "UseMessageFormReturn",
  ],
} as const satisfies Item;
