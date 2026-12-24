import {
  ChoiceCardGroup,
  ChoiceCardMedia,
  ChoiceCardTitle,
  Field,
  FieldLabel,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";

// The tables of a room from above, as the d of a path.
const layouts = [
  { value: "rows", title: "Rows", tables: "M40 26h80M40 44h80M40 62h80" },
  { value: "horseshoe", title: "Horseshoe", tables: "M48 66V26h64v40" },
  { value: "islands", title: "Islands", tables: "M44 30h22M94 30h22M44 60h22M94 60h22" },
];

export default function ChoiceCardPictures() {
  return (
    <Field name="layout" className="w-full max-w-2xl">
      <FieldLabel>Room layout</FieldLabel>
      <RadioGroup defaultValue="horseshoe">
        <ChoiceCardGroup columns={3} minWidth="9rem">
          {layouts.map(({ value, title, tables }) => (
            <RadioCard key={value} value={value} layout="stack" indicator="none">
              <ChoiceCardMedia variant="picture">
                <svg viewBox="0 0 160 90" aria-hidden="true">
                  <path
                    d={tables}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-muted-foreground"
                  />
                </svg>
              </ChoiceCardMedia>
              <ChoiceCardTitle>{title}</ChoiceCardTitle>
            </RadioCard>
          ))}
        </ChoiceCardGroup>
      </RadioGroup>
    </Field>
  );
}
