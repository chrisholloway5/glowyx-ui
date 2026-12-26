"use client";

import {
  FileUpload,
  FileUploadDropzone,
  FileUploadTrigger,
  formatBytes,
  IconButton,
  InlineMessage,
  toast,
  toastUndo,
} from "glowyx-ui";
import { Trash2 } from "lucide-react";
import { papers } from "@/content/papers";
import { fileHref, site } from "@/content/site";
import { accepted, dropFile, keepFiles, takeFiles, useFiles } from "@/lib/files";
import { limits } from "@/lib/limits";
import { paint } from "@/lib/paint";
import type { OwnFile } from "@/lib/types";

async function take(chosen: File[]) {
  const { files, refused, kept } = await takeFiles(chosen);
  for (const { name, why } of refused) toast.error(`${name} wasn't taken: ${why}.`);
  if (files.length === 0) return;
  toast.success(
    files.length === 1 ? `${files[0]?.name} is there` : `${files.length} files are there`,
    {
      description: kept
        ? undefined
        : "This browser keeps nothing. They are gone when you close the page.",
    },
  );
}

async function remove(file: OwnFile) {
  await dropFile(file.id);
  toastUndo({ title: `${file.name} is deleted`, onUndo: () => keepFiles([file]), shortcut: true });
}

/** The papers that the assistant reads, and below them those that somebody has added. */
export function FileList() {
  const { files, ready } = useFiles();
  return (
    <div className="grid gap-12 noscript:mt-6">
      <section aria-labelledby="papers">
        <h2 id="papers" className="font-extrabold font-heading text-xl">
          The papers of {site.name}
        </h2>
        <p className="mt-1 max-w-prose text-muted-foreground">
          The assistant looks in these for every question. They are invented, like the orchard.
        </p>
        <ul className="-mx-4 mt-5 flex list-none flex-col p-0 sm:mx-0">
          {papers.map(({ id, name, about, passages }, place) => (
            <li
              key={id}
              style={paint(place)}
              className="-mb-5 rounded-t-xl bg-(--paint) px-4 pt-3.5 pb-9 text-ink last:mb-0 last:rounded-b-xl last:pb-4 sm:px-5 forced-colors:border"
            >
              <h3 className="wrap-break-word font-extrabold font-heading text-lg leading-snug">
                <a
                  href={fileHref(id)}
                  className="underline-offset-4 outline-none hover:underline focus-visible:underline focus-visible:decoration-2"
                >
                  {name}
                </a>
              </h3>
              <p className="mt-0.5 text-sm">
                {about}. {passages.length} passages.
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="yours" className="noscript:hidden">
        <h2 id="yours" className="font-extrabold font-heading text-xl">
          Yours
        </h2>
        <p className="mt-1 max-w-prose text-muted-foreground">
          They stay in this browser. A file is sent along only with a question that you attach it
          to.
        </p>
        {ready && files.length > 0 && (
          <ul className="mt-4 grid list-none divide-y divide-border border-border border-y p-0">
            {files.map((file) => (
              <li key={file.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <h3 className="wrap-anywhere font-semibold">
                    <a
                      href={fileHref(file.id)}
                      className="rounded-sm underline-offset-4 outline-ring hover:underline focus-visible:outline-2"
                    >
                      {file.name}
                    </a>
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    {formatBytes(file.size, { locale: site.locale })}
                  </p>
                </div>
                <IconButton
                  size="sm"
                  label={`Delete ${file.name}`}
                  onClick={() => void remove(file)}
                >
                  <Trash2 />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
        <FileUpload
          aria-label="Add files"
          multiple
          value={[]}
          accept={accepted}
          maxSize={limits.file}
          onFilesAdded={(added) => void take(added.flatMap(({ file }) => file ?? []))}
          labels={{
            rules: ({ maxSize }) => `Files of text: notes, tables, code. Up to ${maxSize} each`,
          }}
          className="mt-4"
        >
          <FileUploadDropzone>
            <FileUploadTrigger />
          </FileUploadDropzone>
        </FileUpload>
        {ready && files.length === 0 && (
          <InlineMessage className="mt-3">You haven't added any yet.</InlineMessage>
        )}
      </section>
    </div>
  );
}
