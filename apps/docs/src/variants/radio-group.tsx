import {
  Field,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  RadioGroup,
  RadioGroupItem,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/radio-group.ts";

export default function RadioGroupVariant({ value, state }: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"}>
      <Fieldset render={<RadioGroup defaultValue={value === "chosen" ? "pro" : undefined} />}>
        <FieldsetLegend>Plan</FieldsetLegend>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="starter" /> Starter
          </FieldLabel>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="pro" /> Pro
          </FieldLabel>
        </FieldItem>
      </Fieldset>
    </Field>
  );
}
