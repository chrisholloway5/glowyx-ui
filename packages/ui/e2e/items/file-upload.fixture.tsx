import {
  Field,
  FieldError,
  FieldLabel,
  FileUpload,
  FileUploadDropzone,
  FileUploadList,
  FileUploadTrigger,
  Form,
} from "glowyx-ui";
import { useState } from "react";

/** A form that says what it would send. */
export function InForm() {
  const [sent, setSent] = useState("nothing");
  return (
    <div style={{ width: 420, padding: 20 }}>
      <form
        aria-label="Claim"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(
            new FormData(event.currentTarget)
              .getAll("files")
              .map((each) =>
                typeof each === "string" ? `id ${each}` : `${each.name} ${each.size}`,
              )
              .join(", ") || "empty",
          );
        }}
      >
        <FileUpload
          aria-label="Receipts"
          name="files"
          multiple
          accept=".txt,.pdf"
          defaultValue={[{ id: "7", name: "Old.pdf" }]}
        />
        <button type="submit">Send</button>
        <button type="reset">Start again</button>
      </form>
      <p data-testid="sent">{sent}</p>
      <p data-testid="beside">Beside it</p>
    </div>
  );
}

export function Required() {
  return (
    <Form aria-label="Claim" style={{ width: 420, padding: 20 }}>
      <Field name="files">
        <FieldLabel>Receipts</FieldLabel>
        <FileUpload required />
        <FieldError />
      </Field>
      <button type="submit">Send</button>
    </Form>
  );
}

export function Anywhere() {
  return (
    <div style={{ width: 420, padding: 20 }}>
      <FileUpload aria-label="Shared files" multiple accept=".txt">
        <FileUploadDropzone variant="page" />
        <FileUploadTrigger />
        <FileUploadList />
      </FileUpload>
      <p data-testid="beside">Beside it</p>
    </div>
  );
}

const names = [
  "Minutes of the general meeting of the housing association on 3 March 2026.pdf",
  "Lease.pdf",
  "Terrace.png",
];

export function Narrow() {
  return (
    <div style={{ width: 280 }}>
      <FileUpload
        aria-label="Papers"
        multiple
        defaultValue={names.map((name, id) => ({ id: String(id), name, size: 1200 }))}
      >
        <FileUploadDropzone variant="compact" />
        <FileUploadList layout="grid" />
      </FileUpload>
    </div>
  );
}
