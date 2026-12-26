import { MessageForm, type MessageFormProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type messageForm from "../content/items/message-form.ts";

const values = {
  name: "Ines Duarte",
  email: "ines@example.com",
  message: "Is the workshop open on Saturday?",
};

const states: Record<
  CombinationOf<typeof messageForm>["state"],
  NonNullable<MessageFormProps["defaultState"]>
> = {
  idle: {},
  errors: {
    status: "error",
    values: { ...values, email: "ines@example" },
    errors: { email: "This address can't get mail.", message: "Which workshop do you mean?" },
  },
  sending: { status: "pending", values },
  sent: { status: "done", values },
  failed: {
    status: "error",
    values,
    message: "Your message wasn't sent. Check your connection and try again.",
  },
};

export default function MessageFormVariant({ layout, state }: CombinationOf<typeof messageForm>) {
  return (
    <MessageForm
      layout={layout}
      defaultState={states[state]}
      onSend={async () => {}}
      reply="We answer within two working days."
      mailTo="hello@example.com"
      className={layout === "stacked" ? "w-72 max-w-full" : "w-120 max-w-full"}
    />
  );
}
