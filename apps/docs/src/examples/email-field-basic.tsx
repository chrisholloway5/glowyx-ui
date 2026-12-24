import { EmailField, Field, FieldDescription, FieldError, FieldLabel } from "glowyx-ui";

export default function EmailFieldBasic() {
  return (
    <Field name="email" validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Email</FieldLabel>
      <EmailField defaultValue="ada@gmial.com" placeholder="name@example.com" />
      <FieldError />
      <FieldDescription>Go into the field and leave it again.</FieldDescription>
    </Field>
  );
}
