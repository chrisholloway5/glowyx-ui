import {
  Field,
  FieldError,
  FieldLabel,
  Input,
  Wizard,
  WizardActions,
  WizardProgress,
  WizardStep,
  WizardTitle,
} from "glowyx-ui";
import { useEffect, useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/wizard.ts";

const steps = [
  { value: "you", title: "You" },
  { value: "address", title: "Address" },
  { value: "check", title: "Check" },
];

export default function WizardVariant({ layout, progress, state }: CombinationOf<typeof entry>) {
  const root = useRef<HTMLDivElement>(null);

  // Both of the other states come after a press on Next.
  useEffect(() => {
    if (state === "default") return;
    const timer = setTimeout(() =>
      root.current?.querySelector<HTMLElement>("[data-slot=wizard-next]")?.click(),
    );
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <Wizard
      ref={root}
      // Until the button has been pressed, this is all that tells the later states from the first.
      data-becomes={state === "default" ? undefined : state}
      steps={steps}
      defaultStep="address"
      layout={layout}
      className={layout === "side" ? "w-176 max-w-full" : "w-96 max-w-full"}
    >
      {progress !== "none" && <WizardProgress variant={progress} />}
      <WizardStep
        value="address"
        validate={() =>
          state === "checking"
            ? new Promise<undefined>(() => {})
            : { zip: "We don't deliver there." }
        }
      >
        <WizardTitle />
        <Field name="zip">
          <FieldLabel>Postcode</FieldLabel>
          <Input defaultValue="1010" />
          <FieldError />
        </Field>
      </WizardStep>
      <WizardActions />
    </Wizard>
  );
}
