import {
  Button,
  DateField,
  Field,
  FieldError,
  FieldLabel,
  Form,
  FormGrid,
  Input,
  SignaturePad,
} from "glowyx-ui";

export default function SignaturePadContract() {
  return (
    <Form aria-label="Rental agreement" className="w-full max-w-xl">
      <p className="text-sm">
        The tenant takes over the flat at 12 Mill Lane with two sets of keys and pays the rent by
        the third of each month.
      </p>
      <FormGrid columns={2}>
        <Field name="tenant">
          <FieldLabel>Name in full</FieldLabel>
          <Input required autoComplete="name" />
          <FieldError />
        </Field>
        <Field name="date">
          <FieldLabel>Date</FieldLabel>
          <DateField required locale="en-GB" />
          <FieldError />
        </Field>
      </FormGrid>
      <Field name="signature">
        <FieldLabel>Signature of the tenant</FieldLabel>
        <SignaturePad required variant="plain" size="sm" penColor="#1d4ed8" />
        <FieldError match="valueMissing">Sign on the line.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Sign the agreement
      </Button>
    </Form>
  );
}
