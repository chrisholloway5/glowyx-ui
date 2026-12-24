import {
  CheckboxCard,
  ChoiceCardDescription,
  ChoiceCardMedia,
  ChoiceCardMeta,
  ChoiceCardTitle,
  Field,
  RadioCard,
  RadioGroup,
  SwitchCard,
} from "glowyx-ui";
import { LeafIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type choiceCard from "../content/items/choice-card.ts";

export default function ChoiceCardVariant({
  control,
  size,
  layout,
  indicator,
  media,
  state,
}: CombinationOf<typeof choiceCard>) {
  const parts = (
    <>
      {media === "icon" && (
        <ChoiceCardMedia>
          <LeafIcon aria-hidden="true" />
        </ChoiceCardMedia>
      )}
      {media === "picture" && (
        <ChoiceCardMedia variant="picture">
          <span style={{ backgroundImage: "linear-gradient(160deg, #14532d, #65a30d, #fde68a)" }} />
        </ChoiceCardMedia>
      )}
      <ChoiceCardTitle>Green power</ChoiceCardTitle>
      <ChoiceCardDescription>From wind and sun.</ChoiceCardDescription>
      <ChoiceCardMeta>€4</ChoiceCardMeta>
    </>
  );
  const look = { size, layout, className: "w-60 max-w-full" };
  const selected = state === "selected";
  const disabled = state === "disabled";

  if (control === "radio") {
    return (
      <RadioGroup
        aria-label="Power"
        defaultValue={selected ? "green" : null}
        disabled={disabled}
        aria-invalid={state === "invalid" || undefined}
      >
        <RadioCard value="green" indicator={indicator} {...look}>
          {parts}
        </RadioCard>
      </RadioGroup>
    );
  }
  return (
    <Field invalid={state === "invalid"}>
      {control === "checkbox" ? (
        <CheckboxCard defaultChecked={selected} disabled={disabled} indicator={indicator} {...look}>
          {parts}
        </CheckboxCard>
      ) : (
        <SwitchCard
          defaultChecked={selected}
          disabled={disabled}
          indicator={indicator === "start" ? "start" : "end"}
          {...look}
        >
          {parts}
        </SwitchCard>
      )}
    </Field>
  );
}
