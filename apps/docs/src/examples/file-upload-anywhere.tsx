"use client";

import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemActions,
  FileUploadItemPreview,
  FileUploadList,
  FileUploadTrigger,
} from "glowyx-ui";

export default function FileUploadAnywhere() {
  return (
    <FileUpload
      aria-label="Shared files"
      multiple
      defaultValue={[{ id: "minutes", name: "Minutes of 3 March.docx", size: 48_000 }]}
      className="max-w-md rounded-lg border border-border bg-card p-4"
    >
      <FileUploadDropzone variant="page" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-medium text-sm">Shared files</p>
        <FileUploadTrigger size="sm">Add files</FileUploadTrigger>
      </div>
      <FileUploadList>
        {(file) => (
          <FileUploadItem file={file}>
            <FileUploadItemPreview size="sm" />
            <span className="min-w-0 flex-1">{file.name}</span>
            <FileUploadItemActions />
          </FileUploadItem>
        )}
      </FileUploadList>
      <p className="text-muted-foreground text-sm">
        Drop files anywhere on the page, or paste a picture.
      </p>
    </FileUpload>
  );
}
