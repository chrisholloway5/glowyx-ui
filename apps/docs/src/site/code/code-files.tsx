"use client";

import { ChevronRight } from "lucide-react";
import { CopyButton } from "../copy-button";
import { TextLink } from "../prose";
import { useOpened } from "../tabs";
import type { CodeFile } from "./code-file";
import { LateCode } from "./late-code";
import { loadCode } from "./load-code";
import { textOf } from "./runs";

export interface ListedFile {
  file: CodeFile;
  /** Its path, as somebody would name the file. */
  title: string;
  /** The file on GitHub. */
  source: string;
  lines: number;
}

/** The files on GitHub, for whoever has no script. */
function FileLinks({ files }: { files: readonly ListedFile[] }) {
  return (
    <ul className="file-links">
      {files.map(({ title, source }) => (
        <li key={title} dir="ltr">
          <TextLink href={source}>{title} on GitHub</TextLink>
        </li>
      ))}
    </ul>
  );
}

/**
 * Files to copy, by name: each opens to show its code, and is copied without being opened. A file's
 * code is fetched when one of the two is asked for. In a tab that nobody has opened they are links.
 */
export function CodeFiles({ files, open }: { files: readonly ListedFile[]; open?: string }) {
  if (!useOpened()) return <FileLinks files={files} />;
  return (
    <ul className="min-w-0 divide-y divide-border overflow-clip rounded-lg border border-border">
      {files.map(({ file, title, source, lines }) => {
        const name = title.slice(title.lastIndexOf("/") + 1);
        return (
          <li key={title} className="relative">
            <details open={title === open} className="group/file">
              <summary className="flex cursor-pointer list-none items-center gap-2 py-2.5 ps-3 pe-13 text-code leading-6 focus-visible:outline-hidden hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-open/file:rotate-90 motion-reduce:transition-none rtl:rotate-180 rtl:group-open/file:rotate-90"
                />
                <span dir="ltr" className="wrap-anywhere min-w-0 font-mono">
                  <span className="text-muted-foreground">
                    {title.slice(0, title.length - name.length)}
                  </span>
                  <span className="font-medium">{name}</span>
                </span>
                <span className="ms-auto shrink-0 text-muted-foreground text-xs tabular-nums max-sm:hidden">
                  {lines} lines
                </span>
              </summary>
              <LateCode
                file={file}
                title={name}
                source={source}
                lines={lines}
                copy={false}
                className="border-border border-t [--most:--spacing(112)] [&_.code]:rounded-none [&_.code]:border-0 [&_.late-room]:rounded-none [&_.late-room]:border-0 [&_pre]:max-h-(--most)"
              />
            </details>
            <CopyButton
              label={`Copy ${name}`}
              className="bg-transparent hover:bg-muted"
              code={async () => `${textOf(await loadCode(file))}\n`}
            />
          </li>
        );
      })}
    </ul>
  );
}
