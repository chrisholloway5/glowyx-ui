import { EmailField, Field, FieldDescription, FieldError, FieldLabel } from "glowyx-ui";

export default function EmailFieldCompany() {
  return (
    <Field name="work-email" validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Work email</FieldLabel>
      <EmailField
        allowedDomains={["harbour.example", "harbour-labs.example"]}
        complete
        defaultValue="grace@harbor.example"
      />
      <FieldError />
      <FieldDescription>Only for people at Harbour and Harbour Labs.</FieldDescription>
    </Field>
  );
}
