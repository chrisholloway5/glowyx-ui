import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperTitle,
  StepperTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type stepper from "../content/items/stepper.ts";

const steps = [
  { value: "cart", title: "Cart" },
  { value: "address", title: "Address" },
  { value: "payment", title: "Payment" },
];

/** Where people are, so that the step in the middle has the state to show. */
const places = { upcoming: "cart", done: "payment" } as const;

export default function StepperVariant({
  variant,
  orientation,
  size,
  state,
}: CombinationOf<typeof stepper>) {
  const status =
    state === "error" || state === "warning" || state === "loading" ? state : undefined;
  return (
    <Stepper
      steps={steps.map(({ value }) => value)}
      value={state === "upcoming" || state === "done" ? places[state] : "address"}
      variant={variant}
      orientation={orientation}
      size={size}
      label="Your order"
      className="w-120 max-w-full"
    >
      <StepperList>
        {steps.map(({ value, title }) => (
          <StepperItem
            key={value}
            value={value}
            status={value === "address" ? status : undefined}
            disabled={value === "address" && state === "disabled"}
          >
            <StepperTrigger>
              <StepperIndicator />
              <StepperTitle>{title}</StepperTitle>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  );
}
