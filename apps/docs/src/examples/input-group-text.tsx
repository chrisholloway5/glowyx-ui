import {
  Field,
  FieldDescription,
  FieldLabel,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "glowyx-ui";

export default function InputGroupTexts() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Field name="shop">
        <FieldLabel>Shop address</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput autoCapitalize="none" spellCheck={false} placeholder="your-shop" />
          <InputGroupAddon align="end">
            <InputGroupText>.example.com</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
        <FieldDescription>You can change it later.</FieldDescription>
      </Field>
      <Field name="weight">
        <FieldLabel>Weight of the parcel</FieldLabel>
        <InputGroup variant="soft">
          <InputGroupInput inputMode="decimal" defaultValue="2.5" />
          <InputGroupAddon align="end" divided>
            <InputGroupText>kg</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </Field>
    </div>
  );
}
