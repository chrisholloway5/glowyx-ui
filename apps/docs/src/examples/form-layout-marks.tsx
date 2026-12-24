import { Field, FieldDescription, FieldLabel, FieldMark, FormGrid, Input } from "glowyx-ui";

export default function FormLayoutMarks() {
  return (
    <FormGrid className="max-w-xl">
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input autoComplete="name" required />
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" autoComplete="email" required />
      </Field>
      <Field name="company">
        <FieldLabel>
          Company <FieldMark />
        </FieldLabel>
        <Input autoComplete="organization" />
      </Field>
      <Field name="vat">
        <FieldLabel>
          VAT number <FieldMark />
        </FieldLabel>
        <Input />
        <FieldDescription>We print it on your invoices.</FieldDescription>
      </Field>
    </FormGrid>
  );
}
