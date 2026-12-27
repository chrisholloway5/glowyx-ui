"use client";

import {
  Button,
  Checkbox,
  formatBytes,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Progress,
} from "glowyx-ui";
import {
  BookOpenIcon,
  EllipsisIcon,
  FileClockIcon,
  FilePlusIcon,
  FileWarningIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";
import type { Labels } from "./ai-documents-data";
import type { Desk, DocFile } from "./ai-documents-types";

export interface FilesProps
  extends Pick<Desk, "files" | "removeFile" | "restoreFile" | "retryFile"> {
  /** Your logo or name. */
  brand: ReactNode;
  /** The ids of those that questions are about. */
  ticked: readonly string[];
  onTick: (ids: readonly string[], isTicked: boolean) => void;
  /** The id of the file that is open. */
  open: string | undefined;
  /** `from` is what the focus goes back to. */
  onOpen: (id: string, from: Element) => void;
  /** Opens the dialog for files. Without it nobody may add any. */
  onAdd: (() => void) | undefined;
  level: 2 | 3;
  locale: string;
  labels: Labels;
}

/** All files, with a tick at each that is asked. */
export function Files({
  files,
  removeFile,
  restoreFile,
  retryFile,
  brand,
  ticked,
  onTick,
  open,
  onOpen,
  onAdd,
  level,
  locale,
  labels,
}: FilesProps) {
  const [gone, setGone] = useState<Pick<DocFile, "id" | "name"> | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  const Heading = `h${level}` as "h2";
  const ready = files.filter(({ status }) => status === "ready").map(({ id }) => id);

  return (
    <div className="flex min-h-full flex-col">
      <div className="truncate px-4 pt-3 font-semibold">{brand}</div>
      <div className="sticky top-0 z-2 flex min-h-13 items-center gap-2 bg-(--desk-side) ps-4 pe-2 [@media(max-height:26rem)]:static">
        <Heading
          ref={heading}
          id={headingId}
          tabIndex={-1}
          className="m-0 min-w-0 flex-1 rounded-sm font-medium text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          {labels.files}
        </Heading>
        {onAdd && (
          <Button size="sm" variant="secondary" onClick={onAdd}>
            <FilePlusIcon aria-hidden="true" />
            {labels.add}
          </Button>
        )}
      </div>
      {files.length === 0 && (
        <p className="m-0 px-4 py-6 text-muted-foreground text-sm">{labels.noFiles}</p>
      )}
      {ready.length > 1 && (
        <label className="flex min-h-10 cursor-(--glowyx-cursor-action,pointer) items-center gap-3 px-4 text-sm">
          <Checkbox
            checked={ticked.length === ready.length}
            indeterminate={ticked.length > 0 && ticked.length < ready.length}
            onCheckedChange={(checked) => onTick(ready, checked)}
          />
          {labels.all}
        </label>
      )}
      <ul aria-labelledby={headingId} className="m-0 flex-1 list-none px-2 pt-1 pb-4">
        {files.map((file) => (
          <Row
            key={file.id}
            file={file}
            isTicked={ticked.includes(file.id)}
            onTick={(isTicked) => onTick([file.id], isTicked)}
            isOpen={file.id === open}
            onOpen={(from) => onOpen(file.id, from)}
            onRetry={retryFile && (() => retryFile(file.id))}
            onRemove={
              removeFile &&
              (() => {
                removeFile(file.id);
                setGone({ id: file.id, name: file.name });
                // The row goes, and its button with it.
                heading.current?.focus();
              })
            }
            locale={locale}
            labels={labels}
          />
        ))}
      </ul>
      <p role="status" className="sr-only">
        {gone && labels.removed(gone.name)}
      </p>
      {gone && restoreFile && (
        // It stays until it is closed: nobody has to be quick to have a file back.
        <div className="sticky bottom-0 z-2 flex min-w-0 items-center gap-1 border-border border-t bg-(--desk-side) py-2 ps-4 pe-2 text-sm">
          <p aria-hidden="true" className="wrap-anywhere m-0 min-w-0 flex-1">
            {labels.removed(gone.name)}
          </p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              restoreFile(gone.id);
              setGone(null);
              heading.current?.focus();
            }}
          >
            {labels.undo}
          </Button>
          <IconButton
            label={labels.close}
            size="sm"
            variant="ghost"
            onClick={() => {
              setGone(null);
              heading.current?.focus();
            }}
          >
            <XIcon />
          </IconButton>
        </div>
      )}
    </div>
  );
}

interface RowProps {
  file: DocFile;
  isTicked: boolean;
  onTick: (isTicked: boolean) => void;
  isOpen: boolean;
  onOpen: (from: Element) => void;
  onRetry: (() => void) | undefined;
  onRemove: (() => void) | undefined;
  locale: string;
  labels: Labels;
}

function Row({
  file: { name, size, status, progress, error, pages },
  isTicked,
  onTick,
  isOpen,
  onOpen,
  onRetry,
  onRemove,
  locale,
  labels,
}: RowProps) {
  const options = useRef<HTMLButtonElement>(null);
  const isReady = status === "ready";
  const Mark = status === "failed" ? FileWarningIcon : FileClockIcon;
  const facts = [
    pages && labels.pages(pages.length),
    size !== undefined && formatBytes(size, { locale }),
  ].filter(Boolean);
  const percent = new Intl.NumberFormat(locale, { style: "percent" }).format((progress ?? 0) / 100);

  return (
    <li
      tabIndex={-1}
      data-open={isOpen || undefined}
      className="flex min-w-0 items-start gap-3 rounded-md px-2 py-2.5 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring data-open:bg-secondary"
    >
      {isReady ? (
        <Checkbox
          checked={isTicked}
          onCheckedChange={onTick}
          aria-label={labels.tick(name)}
          className="mt-0.5"
        />
      ) : (
        <Mark aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      )}
      <div className="min-w-0 flex-1 text-sm">
        {isReady ? (
          <button
            type="button"
            aria-label={labels.open(name)}
            aria-current={isOpen || undefined}
            onClick={({ currentTarget }) => onOpen(currentTarget)}
            className="wrap-anywhere block w-full cursor-(--glowyx-cursor-action,pointer) rounded-sm border-0 bg-transparent p-0 text-start text-foreground hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
          >
            {name}
          </button>
        ) : (
          <span className="wrap-anywhere block">{name}</span>
        )}
        {isReady && (
          <span className="block text-muted-foreground text-xs/5" suppressHydrationWarning>
            {facts.join(", ")}
          </span>
        )}
        {status === "reading" && (
          <>
            <span
              className="block text-muted-foreground text-xs/5 tabular-nums"
              suppressHydrationWarning
            >
              {labels.reading(percent)}
            </span>
            <Progress
              value={progress ?? null}
              aria-label={labels.readingBar(name)}
              locale={locale}
              size="sm"
              className="mt-1"
            />
          </>
        )}
        {status === "failed" && (
          <>
            <span className="wrap-anywhere block text-destructive text-xs/5">
              {labels.failed} {error}
            </span>
            {onRetry && (
              <Button
                size="sm"
                variant="secondary"
                onClick={({ currentTarget }) => {
                  // The button goes as soon as the file is being read.
                  currentTarget.closest("li")?.focus();
                  onRetry();
                }}
                className="mt-1.5"
              >
                <RotateCcwIcon aria-hidden="true" />
                {labels.again}
              </Button>
            )}
          </>
        )}
      </div>
      {(isReady || onRemove) && (
        <Menu>
          <MenuTrigger
            render={
              <IconButton
                ref={options}
                label={labels.options(name)}
                size="sm"
                variant="ghost"
                className="-my-1 text-muted-foreground"
              />
            }
          >
            <EllipsisIcon />
          </MenuTrigger>
          <MenuContent align="end">
            {isReady && (
              <MenuItem onClick={() => options.current && onOpen(options.current)}>
                <BookOpenIcon aria-hidden="true" />
                {labels.read}
              </MenuItem>
            )}
            {onRemove && (
              <MenuItem onClick={onRemove}>
                <XIcon aria-hidden="true" />
                {labels.remove}
              </MenuItem>
            )}
          </MenuContent>
        </Menu>
      )}
    </li>
  );
}
