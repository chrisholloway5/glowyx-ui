import {
  FileUpload,
  FileUploadDropzone,
  FileUploadList,
  FileUploadTrigger,
  type UploadFile,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type fileUpload from "../content/items/file-upload.ts";

const states: Record<string, Partial<UploadFile>> = {
  uploading: { status: "uploading", progress: 60 },
  done: { status: "done" },
  error: { status: "error", error: "Too large" },
};

export default function FileUploadVariant({
  dropzone,
  size,
  layout,
  state,
}: CombinationOf<typeof fileUpload>) {
  const isEmpty = state === "empty" || state === "invalid";
  return (
    <FileUpload
      aria-label="Papers"
      multiple
      accept=".pdf"
      locale="en-US"
      size={size}
      disabled={state === "disabled"}
      invalid={state === "invalid"}
      value={isEmpty ? [] : [{ id: "lease", name: "Lease.pdf", size: 248_000, ...states[state] }]}
      className="w-72"
    >
      {dropzone === "none" ? (
        <FileUploadTrigger className="self-start" />
      ) : (
        <FileUploadDropzone variant={dropzone} />
      )}
      <FileUploadList layout={layout} />
    </FileUpload>
  );
}
