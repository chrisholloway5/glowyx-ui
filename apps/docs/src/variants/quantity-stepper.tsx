import { QuantityStepper, type QuantityStepperProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type quantityStepper from "../content/items/quantity-stepper.ts";

const states: Record<CombinationOf<typeof quantityStepper>["state"], QuantityStepperProps> = {
  default: { defaultValue: 3 },
  "at the least": { defaultValue: 1 },
  removable: { defaultValue: 1, onRemove: () => {} },
  "at the most": { defaultValue: 6, max: 6 },
  collapsed: { collapsed: "zero" },
  pending: { defaultValue: 3, pending: true },
  disabled: { defaultValue: 3, disabled: true },
};

export default function QuantityStepperVariant({
  state,
  ...props
}: CombinationOf<typeof quantityStepper>) {
  return <QuantityStepper {...props} {...states[state]} itemName="Linen shirt" locale="en-IE" />;
}
