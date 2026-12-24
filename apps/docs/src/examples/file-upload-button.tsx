import {
  Field,
  FieldDescription,
  FieldLabel,
  FileUpload,
  FileUploadList,
  FileUploadTrigger,
} from "glowyx-ui";
import { PaperclipIcon } from "lucide-react";

export default function FileUploadButton() {
  return (
    <Field name="attachments" className="w-full max-w-sm">
      <FieldLabel>Attachments</FieldLabel>
      <FileUpload multiple maxSize={25_000_000} size="sm">
        <FileUploadList />
        <FileUploadTrigger className="self-start">
          <PaperclipIcon aria-hidden="true" />
          Attach files
        </FileUploadTrigger>
      </FileUpload>
      <FieldDescription>Up to 25 MB each.</FieldDescription>
    </Field>
  );
}
