import {
  CheckboxCard,
  CheckboxGroup,
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardMedia,
  ChoiceCardMeta,
  ChoiceCardTitle,
  Field,
  Fieldset,
  FieldsetLegend,
} from "glowyx-ui";
import { BikeIcon, CoffeeIcon, DogIcon } from "lucide-react";

const extras = [
  {
    value: "breakfast",
    title: "Breakfast",
    text: "Until 11 o'clock.",
    price: "€14",
    Icon: CoffeeIcon,
  },
  { value: "bike", title: "Bicycle", text: "With a lock and a map.", price: "€18", Icon: BikeIcon },
];

export default function ChoiceCardCheckboxes() {
  return (
    <Field name="extras" className="w-full max-w-md">
      <Fieldset render={<CheckboxGroup defaultValue={["breakfast"]} />}>
        <FieldsetLegend>Extras for each night</FieldsetLegend>
        <ChoiceCardGroup>
          {extras.map(({ value, title, text, price, Icon }) => (
            <CheckboxCard key={value} value={value} indicator="end">
              <ChoiceCardMedia>
                <Icon aria-hidden="true" />
              </ChoiceCardMedia>
              <ChoiceCardTitle>{title}</ChoiceCardTitle>
              <ChoiceCardDescription>{text}</ChoiceCardDescription>
              <ChoiceCardMeta>{price}</ChoiceCardMeta>
            </CheckboxCard>
          ))}
          <CheckboxCard value="dog" indicator="end" disabled>
            <ChoiceCardMedia>
              <DogIcon aria-hidden="true" />
            </ChoiceCardMedia>
            <ChoiceCardTitle>Dog</ChoiceCardTitle>
            <ChoiceCardDescription>Not possible in this room.</ChoiceCardDescription>
            <ChoiceCardMeta>€10</ChoiceCardMeta>
          </CheckboxCard>
        </ChoiceCardGroup>
      </Fieldset>
    </Field>
  );
}
