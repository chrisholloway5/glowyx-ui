import { PayButton, type PayButtonProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type payButton from "../content/items/pay-button.ts";

const states: Partial<Record<CombinationOf<typeof payButton>["state"], PayButtonProps>> = {
  blocked: { blocked: "Add an address first." },
  unclear: { status: "unclear", onCheck: async () => "unclear" },
};

export default function PayButtonVariant({ state, ...props }: CombinationOf<typeof payButton>) {
  return (
    <div className="w-64">
      <PayButton
        {...props}
        amount="64.90"
        currency="EUR"
        locale="en-IE"
        {...(states[state] ?? { status: state === "blocked" ? "idle" : state })}
      />
    </div>
  );
}
