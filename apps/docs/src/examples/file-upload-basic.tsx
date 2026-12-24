import { Field, FieldError, FieldLabel, FileUpload } from "glowyx-ui";

export default function FileUploadBasic() {
  return (
    <Field name="receipts" className="w-full max-w-md">
      <FieldLabel>Receipts</FieldLabel>
      <FileUpload accept=".pdf,image/*" maxSize={10_000_000} maxFiles={5} />
      <FieldError />
    </Field>
  );
}
