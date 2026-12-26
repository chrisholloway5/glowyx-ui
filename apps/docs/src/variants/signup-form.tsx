import { SignupForm, type SignupFormState } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type signupForm from "../content/items/signup-form.ts";

const states: Record<CombinationOf<typeof signupForm>["state"], SignupFormState> = {
  idle: {},
  error: { status: "error", email: "ines@example.com", error: "This address can't get mail." },
  sending: { status: "pending", email: "ines@example.com" },
  confirm: { status: "confirm", email: "ines@example.com" },
  done: { status: "done", email: "ines@example.com" },
};

export default function SignupFormVariant({
  layout,
  size,
  state,
}: CombinationOf<typeof signupForm>) {
  return (
    <SignupForm
      layout={layout}
      size={size}
      defaultState={states[state]}
      onSubscribe={async () => ({ confirm: true })}
      note="One letter a month."
      className={layout === "stacked" ? "w-72 max-w-full" : "w-96 max-w-full"}
    />
  );
}
