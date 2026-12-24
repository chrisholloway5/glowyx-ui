import {
  Field,
  FieldDescription,
  FieldLabel,
  FileUpload,
  FileUploadDropzone,
  FileUploadList,
} from "glowyx-ui";

export default function FileUploadOneDocument() {
  return (
    <Field name="cv" className="w-full max-w-md">
      <FieldLabel>Your CV</FieldLabel>
      <FileUpload accept=".pdf,.docx" maxSize={5_000_000}>
        <FileUploadDropzone variant="compact" />
        <FileUploadList />
      </FileUpload>
      <FieldDescription>Another file takes the place of the first one.</FieldDescription>
    </Field>
  );
}
