"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { RotateCwIcon, UploadIcon, XIcon } from "lucide-react";
import {
  type ComponentPropsWithRef,
  type CSSProperties,
  createContext,
  type FocusEvent,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useInsertionEffect,
  useReducer,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFileDrop } from "../../hooks/use-file-drop.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useObjectUrl } from "../../hooks/use-object-url.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type FileKind, fileKind } from "../../lib/file-kind.js";
import { acceptsFile, checkFiles, type FileProblem } from "../../lib/file-rules.js";
import { formatBytes } from "../../lib/file-size.js";
import { runsScript } from "../../lib/script-address.js";
import { Button, type ButtonProps } from "./button.js";
import {
  FileItem,
  type FileItemLabels,
  type FileItemProps,
  FileThumb,
  type FileThumbProps,
} from "./file-item.js";
import { IconButton } from "./icon-button.js";
import { IconTile } from "./icon-tile.js";
import { InlineMessage } from "./inline-message.js";
import { Progress, type ProgressProps } from "./progress.js";

type Size = "sm" | "md" | "lg";

/** One file in the list: chosen just now, or on the server already. */
export interface UploadFile {
  id: string;
  /** What was chosen. One without it stands for a file that is on the server already. */
  file?: File | undefined;
  name: string;
  /** In bytes. */
  size?: number | undefined;
  /** Its MIME type. */
  type?: string | undefined;
  /** Where a file on the server can be opened. */
  url?: string | undefined;
  /** The address of a small picture of a file on the server. Default: `url`, if the file is a picture. */
  preview?: string | undefined;
  /** Default `"ready"`: with `upload` it waits for its turn, without it there is nothing to wait for. */
  status?: "ready" | "uploading" | "done" | "error" | undefined;
  /** From 0 to 100 while it is uploaded, or `null` when nobody knows. */
  progress?: number | null | undefined;
  /** Why the upload failed. */
  error?: string | undefined;
  /**
   * What the form sends in place of the file: the text that `upload` gave. For a file on the server it
   * is the `id` when left out.
   */
  value?: string | undefined;
}

/** What is wrong with a file that isn't taken. */
export type FileUploadProblem = FileProblem | "folder";

export interface FileUploadRefusal {
  file: File;
  problem: FileUploadProblem;
}

/** What `upload` gets for each file. */
export interface FileUploadTask {
  file: File;
  /** Stops the upload when its file is removed or the page goes. Hand it on to the request. */
  signal: AbortSignal;
  /** Tells how much has arrived, from 0 to 100. Without a call the bar only says that it goes on. */
  onProgress: (percent: number) => void;
}

/** Why the files changed. */
export interface FileUploadDetails {
  reason: "add" | "remove" | "clear" | "retry" | "upload";
}

/** The rules as the words for them need them. */
export interface FileUploadRules {
  /** Whole kinds of files that are taken, such as `"image"`. */
  kinds: FileKind[];
  /** Single types that are taken: `"PDF"`, `"DOCX"`. */
  types: string[];
  /** The least that one file has to have, written out: `"10 kB"`. `null` when it only mustn't be empty. */
  minSize: string | null;
  /** The most that one file may have: `"10 MB"`. */
  maxSize: string | null;
  maxFiles: number | null;
}

export interface FileUploadLabels {
  /** The button. Default "Choose files", or "Choose a file". */
  choose: (many: boolean) => string;
  /** The button once the only file is there. Default "Replace". */
  replace: string;
  /** The line in the dropzone. A phone, where nobody can drop, doesn't show it. Default "Drop files here". */
  drop: (many: boolean) => string;
  /** The same line while files are held above it. Default "Let go to add them". */
  release: (many: boolean) => string;
  /** The same line while files are held above it that don't fit. Default "This type of file can't be added here". */
  wrongType: string;
  /** What is allowed. Default "PDF or images, up to 10 MB each, 5 files at most". An empty text shows none. */
  rules: (rules: FileUploadRules) => string;
  /** Why a file wasn't taken. Default "Film.mov is too large. The limit is 10 MB." */
  refused: (name: string, problem: FileUploadProblem, rules: FileUploadRules) => string;
  /** After the first refused files. Default "7 more files were not added." */
  moreRefused: (count: number) => string;
  /** Said when files were added. Default "Lease.pdf added", or "3 files added". */
  added: (names: string[]) => string;
  /** Said when a file was removed. Default "Lease.pdf removed". */
  removed: (name: string) => string;
  /** Said when all were removed. Default "All files removed". */
  cleared: string;
  /** The name of the list. Default "Files". */
  list: string;
  /** Beside a file that waits for its turn. Default "Waiting". */
  waiting: string;
  /** The name of the cross while its file is uploaded. Default "Cancel the upload of Lease.pdf". */
  cancel: (name: string) => string;
  /** The button that removes all. Default "Remove all". */
  clear: string;
  /** Why a form can't be sent while files are on their way. Default "Wait until all files are uploaded." */
  unfinished: string;
  /** Why it can't be sent after an upload failed. Default "Some files were not uploaded. Try again or remove them." */
  incomplete: string;
  /** The words of each file in the list. See File Item. */
  item: Partial<FileItemLabels>;
}

const plurals: Partial<Record<FileKind, string>> = {
  image: "images",
  video: "videos",
  audio: "audio files",
  text: "text files",
  sheet: "spreadsheets",
  slides: "presentations",
  document: "documents",
  archive: "archives",
  font: "fonts",
  model: "3D models",
};

const files = (count: number) => `${count} ${count === 1 ? "file" : "files"}`;

function whyRefused(name: string, problem: FileUploadProblem, rules: FileUploadRules): string {
  switch (problem) {
    case "type":
      return `${name} is not a type of file that can be added here.`;
    case "too-large":
      return `${name} is too large. The limit is ${rules.maxSize}.`;
    case "too-small":
      return rules.minSize
        ? `${name} is too small. It needs ${rules.minSize} or more.`
        : `${name} is empty.`;
    case "too-many":
      return `${name} was not added. The limit is ${files(rules.maxFiles ?? 1)}.`;
    case "duplicate":
      return `${name} is in the list already.`;
    case "folder":
      return `${name} is a folder. Choose the files in it.`;
  }
}

const english: FileUploadLabels = {
  choose: (many) => (many ? "Choose files" : "Choose a file"),
  replace: "Replace",
  drop: (many) => (many ? "Drop files here" : "Drop a file here"),
  release: (many) => (many ? "Let go to add them" : "Let go to add it"),
  wrongType: "This type of file can't be added here",
  rules: ({ kinds, types, minSize, maxSize, maxFiles }) => {
    const names = [...types, ...kinds.map((kind) => plurals[kind] ?? kind)];
    const last = names.pop();
    const size = minSize
      ? maxSize
        ? `from ${minSize} to ${maxSize}`
        : `at least ${minSize}`
      : maxSize && `up to ${maxSize}`;
    const text = [
      names.length > 0 ? `${names.join(", ")} or ${last}` : last,
      size && `${size}${maxFiles === 1 ? "" : " each"}`,
      maxFiles !== null && maxFiles > 1 && `${files(maxFiles)} at most`,
    ]
      .filter(Boolean)
      .join(", ");
    return text.charAt(0).toUpperCase() + text.slice(1);
  },
  refused: whyRefused,
  moreRefused: (count) => `${count} more ${count === 1 ? "file was" : "files were"} not added.`,
  added: (names) => (names.length === 1 ? `${names[0]} added` : `${names.length} files added`),
  removed: (name) => `${name} removed`,
  cleared: "All files removed",
  list: "Files",
  waiting: "Waiting",
  cancel: (name) => `Cancel the upload of ${name}`,
  clear: "Remove all",
  unfinished: "Wait until all files are uploaded.",
  incomplete: "Some files were not uploaded. Try again or remove them.",
  item: {},
};

/** The parts of an input's `accept` as names: `"image/*,.pdf"` is all pictures, and PDF. */
function readAccept(accept = ""): Pick<FileUploadRules, "kinds" | "types"> {
  const kinds = new Set<FileKind>();
  const types = new Set<string>();
  for (const part of accept.toLowerCase().split(",")) {
    const [, ending, group, subtype] =
      /^\s*(?:\.(\S+)|(\w+)\/([^\s;]+))/.exec(part) ?? ([] as undefined[]);
    if (ending) types.add(ending.toUpperCase());
    else if (group && subtype) {
      const short = /^(?:x-)?([a-z0-9]{2,5})(?:\+xml)?$/.exec(subtype)?.[1];
      if (subtype === "*" || subtype === "plain") kinds.add(fileKind("", `${group}/any`));
      else if (short || group !== "application") types.add((short ?? subtype).toUpperCase());
      // "application/vnd.oasis…" says nothing to people.
      else kinds.add(fileKind("", part.trim()));
    }
  }
  kinds.delete("other");
  return { kinds: [...kinds], types: [...types] };
}

interface Shared {
  size: Size;
  disabled: boolean;
  invalid: boolean;
  many: boolean;
  accept: string | undefined;
  folders: boolean;
  files: readonly UploadFile[];
  words: FileUploadLabels;
  /** What is allowed, in words. */
  rules: string;
  locale: Intl.LocalesArgument;
  root: RefObject<HTMLElement | null>;
  /** The Field's hint and its error. */
  describedBy: string | undefined;
  open: () => void;
  add: (chosen: File[], others: File[]) => void;
  remove: (file: UploadFile) => void;
  clear: () => void;
  /** `undefined` when nothing is uploaded from here. */
  retry: ((file: UploadFile) => void) | undefined;
}

const UploadContext = createContext<Shared | null>(null);
/** The id of the rules, for the button beside them. */
const RulesContext = createContext<string | undefined>(undefined);
const LayoutContext = createContext<"list" | "grid">("list");
const ItemContext = createContext<UploadFile | null>(null);

function useUpload(part: string): Shared {
  const upload = useContext(UploadContext);
  if (!upload) throw new Error(`Glowyx UI: ${part} must stand inside a FileUpload.`);
  return upload;
}

function useItem(part: string): UploadFile {
  const file = useContext(ItemContext);
  if (!file) throw new Error(`Glowyx UI: ${part} must stand inside a FileUploadItem.`);
  return file;
}

const TRIGGER = "[data-slot=file-upload-trigger]";
/** File Item gives its cross this name, and so do we: both hand the focus on to the next one. */
const REMOVE = "[data-slot=file-item-remove]:not(:disabled)";

const activeIn = (element: Element) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement;

const statusOf = ({ status = "ready" }: UploadFile) => status;
const isImage = ({ name, type }: UploadFile) => fileKind(name, type) === "image";

/** What went wrong, if somebody wrote it for people. The browser's own errors, "Failed to fetch", aren't. */
function messageOf(error: unknown): string | undefined {
  if (!(error instanceof Error) || error instanceof TypeError) return undefined;
  if (typeof DOMException === "function" && error instanceof DOMException) return undefined;
  return error.message || undefined;
}

let made = 0;
function toUploadFile(file: File): UploadFile {
  made += 1;
  const id = `new-${made}-${Math.random().toString(36).slice(2, 8)}`;
  return { id, file, name: file.name, size: file.size, type: file.type, status: "ready" };
}

// As in FormValue: the browser checks and focuses only what is on the page.
const unseen: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};

type InputProps = ComponentPropsWithRef<"input"> & Record<`data-${string}`, unknown>;

/** A component of its own inside the Field's control, so that this comes before Base UI looks at a new value. */
function Validity({ input, message }: { input: RefObject<HTMLInputElement>; message: string }) {
  useIsomorphicLayoutEffect(() => {
    input.current?.setCustomValidity(message);
  }, [input, message]);
  return null;
}

/** The input that sends the chosen files: what the list shows, also after one was removed. */
function Carrier({
  sent,
  resets,
  ...props
}: ComponentPropsWithRef<"input"> & { sent: readonly UploadFile[]; resets: number }) {
  const input = useRef<HTMLInputElement>(null);
  useIsomorphicLayoutEffect(() => {
    // Test environments have no such class.
    if (!input.current || typeof DataTransfer === "undefined") return;
    const data = new DataTransfer();
    for (const { file } of sent) if (file) data.items.add(file);
    input.current.files = data.files;
    // `resets`: a reset of the form has emptied it.
  }, [sent, resets]);
  return <input {...props} ref={input} type="file" multiple hidden />;
}

const Root = forwardRef<HTMLElement, PartProps<"div"> & { state: Record<string, unknown> }>(
  function Root({ state, ...props }, ref) {
    return usePart(
      "div",
      "file-upload",
      // relative holds the hidden input and the text for screen readers.
      "relative flex w-full min-w-0 flex-col gap-3 text-foreground",
      props,
      ref,
      state,
    );
  },
);

export interface FileUploadOwnProps {
  /** The files, when you keep them yourself. */
  value?: readonly UploadFile[] | undefined;
  /** The files at the start, and after a reset of the form. Default none. */
  defaultValue?: readonly UploadFile[] | undefined;
  /** Runs with all the files whenever one comes, goes, or gets on with its upload. */
  onValueChange?: ((value: UploadFile[], details: FileUploadDetails) => void) | undefined;
  /** Runs with the files that were taken. */
  onFilesAdded?: ((files: UploadFile[]) => void) | undefined;
  /** Runs with the files that were not taken, each with its problem. They are shown and said anyway. */
  onFilesRefused?: ((refused: FileUploadRefusal[]) => void) | undefined;
  /**
   * Uploads one file as soon as it is chosen. When its promise resolves the file is done, and a text it
   * resolves to is what the form sends. When it rejects, the file can be tried again, and the message of
   * an `Error` you throw is shown. Without it the files themselves are sent with the form.
   */
  upload?: ((task: FileUploadTask) => Promise<unknown>) | undefined;
  /** How many are uploaded at the same time. Default `3`. */
  concurrency?: number | undefined;
  /** What an input's `accept` holds: `"image/*,.pdf"`. Dropped and pasted files are held to it too. */
  accept?: string | undefined;
  /** The most bytes that one file may have: `10_000_000` is 10 MB. */
  maxSize?: number | undefined;
  /** The fewest bytes. Default `1`, which refuses empty files. */
  minSize?: number | undefined;
  /** The most files there may be. With 1, the next file takes the place of the last one. */
  maxFiles?: number | undefined;
  /** Takes several files. Default `true` with a `maxFiles` over 1 or a `directory`, else `false`. */
  multiple?: boolean | undefined;
  /** Chooses whole folders, and takes the files in a dropped one. Default `false`. */
  directory?: boolean | undefined;
  /** Opens a phone's camera in place of its files: `"user"` the front one, `"environment"` the back one. */
  capture?: boolean | "user" | "environment" | undefined;
  /** The name in the form's data, which has one entry for each file. The name of a Field comes first. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Marks it as wrong. A Field does that by itself. Default `false`. */
  invalid?: boolean | undefined;
  /** The size of all parts. Default `"md"`. */
  size?: Size | undefined;
  /** How sizes and percentages are written. Default: the visitor's language. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<FileUploadLabels> | undefined;
  /** The parts. Default: a FileUploadDropzone and a FileUploadList. */
  children?: ReactNode | undefined;
}

export type FileUploadProps = FileUploadOwnProps &
  Omit<PartProps<"div">, keyof FileUploadOwnProps | "onChange">;

const none: readonly never[] = [];
/** So many refused files are named one by one. */
const NAMED = 4;

/**
 * Chooses files, checks them, and sends them with a form or uploads each at once. `ref`, `className`
 * and every other prop go to the element around the parts.
 */
export const FileUpload = forwardRef<HTMLElement, FileUploadProps>(function FileUpload(
  {
    value,
    defaultValue = none,
    onValueChange,
    onFilesAdded,
    onFilesRefused,
    upload,
    concurrency = 3,
    accept,
    maxSize,
    minSize,
    maxFiles,
    directory = false,
    multiple = directory || (maxFiles ?? 1) > 1,
    capture,
    name,
    form,
    required = false,
    disabled = false,
    invalid = false,
    size = "md",
    locale: ownLocale,
    labels,
    children,
    onFocus,
    onBlur,
    ...props
  },
  forwardedRef,
) {
  const words = { ...english, ...labels };
  const locale = useFormatLocale(ownLocale);
  const root = useRef<HTMLElement>(null);
  const checked = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const isRefused = useRef(false);
  const { key: resets, ref: resetRef } = useFormReset<HTMLElement>();
  const rootRef = useMergedRefs(root, resetRef, forwardedRef);
  const [files, setFiles] = useResetValue(resets, value, defaultValue);
  const [refused, setRefused] = useResetValue<readonly FileUploadRefusal[]>(
    resets,
    undefined,
    none,
  );
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);
  const { announce, region } = useAnnounce();

  const many = multiple && maxFiles !== 1;
  const rules: FileUploadRules = {
    ...readAccept(accept),
    minSize: minSize !== undefined && minSize > 1 ? formatBytes(minSize, { locale }) : null,
    maxSize: maxSize === undefined ? null : formatBytes(maxSize, { locale }),
    maxFiles: many ? (maxFiles ?? null) : 1,
  };

  /** The files after what was done so far: several uploads get on between two renders. */
  const latest = useRef(files);
  useInsertionEffect(() => {
    latest.current = files;
  });
  const change = useStableCallback(
    (
      make: (files: readonly UploadFile[]) => readonly UploadFile[],
      reason: FileUploadDetails["reason"],
    ) => {
      const next = make(latest.current);
      latest.current = next;
      setFiles(next);
      // An owner who refuses may not render, and what was asked for would count for ever.
      renderAgain();
      onValueChange?.([...next], { reason });
    },
  );
  const patch = (
    id: string,
    changes: Partial<UploadFile>,
    reason: FileUploadDetails["reason"] = "upload",
  ) =>
    change((all) => all.map((file) => (file.id === id ? { ...file, ...changes } : file)), reason);

  const running = useRef(new Map<string, AbortController>());
  const send = useStableCallback((id: string, file: File) => {
    const task = new AbortController();
    const { signal } = task;
    running.current.set(id, task);
    let last: number | null = null;
    const onProgress = (percent: number) => {
      const next = Math.round(percent);
      if (next === last || running.current.get(id) !== task) return;
      last = next;
      patch(id, { progress: next });
    };
    const settle = (result: Partial<UploadFile>) => {
      if (signal.aborted) return;
      running.current.delete(id);
      patch(id, { progress: undefined, ...result });
    };
    patch(id, { status: "uploading", progress: null, error: undefined });
    new Promise((resolve) => resolve(upload?.({ file, signal, onProgress }))).then(
      (value) => settle({ status: "done", value: typeof value === "string" ? value : undefined }),
      (error) => settle({ status: "error", error: messageOf(error) }),
    );
  });

  const isUnderway = (file: UploadFile) =>
    statusOf(file) === "uploading" || Boolean(upload && file.file && statusOf(file) === "ready");

  // After every render: a file that has gone is stopped, and the next one takes its place.
  useEffect(() => {
    const tasks = running.current;
    for (const [id, task] of tasks) {
      if (files.some((file) => file.id === id)) continue;
      task.abort();
      tasks.delete(id);
    }
    if (!upload) return;
    for (const item of files) {
      if (tasks.size >= Math.max(1, concurrency)) break;
      // Also one that was on its way when the component went and came back.
      if (item.file && isUnderway(item) && !tasks.has(item.id)) send(item.id, item.file);
    }
  });
  useEffect(() => {
    const tasks = running.current;
    return () => {
      for (const task of tasks.values()) task.abort();
      tasks.clear();
    };
  }, []);

  const add = (chosen: File[], others: File[] = []) => {
    // A native fieldset disables us without a word.
    if ((chosen.length === 0 && others.length === 0) || picker.current?.matches(":disabled"))
      return;
    const result = checkFiles(chosen, {
      accept,
      maxSize,
      minSize,
      maxFiles: many ? maxFiles : 1,
      current: many
        ? latest.current.map(({ name, size = -1, file }) => ({
            name,
            size,
            lastModified: file?.lastModified,
          }))
        : undefined,
    });
    const added = result.accepted.map(toUploadFile);
    const wrong: FileUploadRefusal[] = [
      ...result.refused,
      ...others.map((file) => ({
        file,
        problem: acceptsFile(file, accept) ? ("folder" as const) : ("type" as const),
      })),
    ];
    setRefused(wrong);
    if (added.length > 0) change((all) => (many ? [...all, ...added] : added), "add");
    announce(
      [
        added.length > 0 && `${words.added(added.map((file) => file.name))}.`,
        ...reasons(wrong, words, rules),
      ]
        .filter(Boolean)
        .join(" "),
    );
    if (added.length > 0) onFilesAdded?.(added);
    if (wrong.length > 0) onFilesRefused?.(wrong);
  };

  /** Where the focus goes when what had it has gone with its file: the nearest first. */
  const next = useRef<(HTMLElement | null | undefined)[] | null>(null);
  useIsomorphicLayoutEffect(() => {
    const places = next.current;
    next.current = null;
    if (!places) return;
    // File Item hands on the focus of its own cross in this way, and before us.
    queueMicrotask(() => {
      const active = root.current && activeIn(root.current);
      if (active && !active.matches("body")) return;
      places.find((place) => place?.isConnected)?.focus();
    });
  }, [files]);
  const leave = (isLast: boolean) => {
    const trigger = root.current?.querySelector<HTMLElement>(TRIGGER);
    const all = [...(root.current?.querySelectorAll<HTMLElement>(REMOVE) ?? [])];
    const at = root.current ? all.indexOf(activeIn(root.current) as HTMLElement) : -1;
    next.current =
      isLast || at < 0 ? [trigger] : [...all.slice(at + 1), ...all.slice(0, at).reverse(), trigger];
    setRefused(none);
  };

  const sent = files.flatMap((file) =>
    file.file ? (upload ? (file.value ?? []) : []) : (file.value ?? file.id),
  );
  const chosen = files.filter(({ file }) => file);
  const message = files.some(isUnderway)
    ? words.unfinished
    : files.some((file) => statusOf(file) === "error")
      ? words.incomplete
      : "";

  const shared: Omit<Shared, "disabled" | "invalid" | "describedBy"> = {
    size,
    many,
    accept,
    folders: directory,
    files,
    words,
    rules: words.rules(rules),
    locale,
    root,
    open: () => picker.current?.click(),
    add,
    remove: (file) => {
      leave(files.length === 1);
      announce(words.removed(file.name));
      change((all) => all.filter(({ id }) => id !== file.id), "remove");
    },
    clear: () => {
      leave(true);
      announce(words.cleared);
      change(() => none, "clear");
    },
    retry: upload && ((file) => patch(file.id, { status: "ready", error: undefined }, "retry")),
  };

  const draw = (
    {
      name,
      disabled,
      onFocus: onFieldFocus,
      onBlur: onFieldBlur,
      "aria-labelledby": labelledBy,
      "aria-describedby": describedBy,
      ...control
    }: InputProps,
    isWrong: boolean,
  ) => {
    // Base UI reads the value of what lost the focus, and here that isn't an input.
    const fromInput = (event: FocusEvent<HTMLElement>) =>
      Object.create(event, {
        currentTarget: { value: checked.current },
      }) as FocusEvent<HTMLInputElement>;
    const isWithin = ({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) =>
      currentTarget.contains(relatedTarget);
    const isInvalid = invalid || isWrong;
    return (
      <UploadContext.Provider
        value={{ ...shared, disabled: disabled === true, invalid: isInvalid, describedBy }}
      >
        <Root
          role="group"
          aria-labelledby={props["aria-label"] ? undefined : labelledBy}
          {...props}
          ref={rootRef}
          aria-disabled={disabled || undefined}
          state={{
            "data-size": size,
            "data-disabled": disabled ? "" : undefined,
            "data-invalid": isInvalid ? "" : undefined,
          }}
          onFocus={(event) => {
            onFocus?.(event);
            if (!isWithin(event)) onFieldFocus?.(fromInput(event));
          }}
          onBlur={(event) => {
            onBlur?.(event);
            if (!isWithin(event)) onFieldBlur?.(fromInput(event));
          }}
        >
          {children ?? (
            <>
              <FileUploadDropzone />
              <FileUploadList />
            </>
          )}
          {refused.length > 0 && (
            <ul data-slot="file-upload-refused" className="flex flex-col items-start gap-1">
              {reasons(refused, words, rules).map((reason, index) => (
                <InlineMessage
                  // biome-ignore lint/suspicious/noArrayIndexKey: two files may have one name, and a line holds no state
                  key={index}
                  render={<li />}
                  tone="error"
                  className="text-destructive wrap-anywhere forced-colors:font-semibold"
                >
                  {reason}
                </InlineMessage>
              ))}
            </ul>
          )}
          {/* What is checked: the names of the files that can be sent. It has no name of its own. */}
          <input
            {...control}
            type="text"
            aria-invalid={false}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            data-unseen=""
            style={unseen}
            disabled={disabled}
            required={required && files.length === 0}
            form={form}
            onChange={() => {}}
            onInvalid={() => {
              isRefused.current = true;
            }}
            onFocus={() => {
              const passOn = () =>
                root.current
                  ?.querySelector<HTMLElement>(TRIGGER)
                  ?.focus({ focusVisible: true } as FocusOptions);
              // Later, or Firefox leaves its message over the page: see FormValue.
              if (isRefused.current) setTimeout(passOn);
              else passOn();
              isRefused.current = false;
            }}
          />
          <Validity input={checked as RefObject<HTMLInputElement>} message={message} />
          {/* Without a name too, and emptied each time, so that the same file can be chosen again. */}
          <input
            ref={picker as RefObject<HTMLInputElement>}
            type="file"
            hidden
            data-slot="file-upload-picker"
            accept={accept}
            capture={capture}
            multiple={many}
            disabled={disabled}
            // Of no form, so that no form's reset or data has to do with it.
            form=""
            {...(directory && ({ webkitdirectory: "" } as object))}
            onChange={(event) => {
              const chosen = [...(event.currentTarget.files ?? [])];
              event.currentTarget.value = "";
              add(chosen);
            }}
          />
          {name && !upload && chosen.length > 0 && (
            <Carrier sent={files} resets={resets} name={name} disabled={disabled} form={form} />
          )}
          {name &&
            sent.map((each, index) => (
              <input
                // biome-ignore lint/suspicious/noArrayIndexKey: a server may give two files one value
                key={index}
                type="hidden"
                name={name}
                value={each}
                disabled={disabled}
                form={form}
              />
            ))}
          {region}
        </Root>
      </UploadContext.Provider>
    );
  };

  return (
    <BaseField.Control
      ref={checked}
      name={name}
      disabled={disabled}
      value={files
        .filter((file) => !isUnderway(file))
        .map((file) => file.name)
        .join(", ")}
      render={(props, state) => draw(props as InputProps, state.valid === false)}
    />
  );
});

/** A sentence for each refused file, or for the first ones and the number of the others. */
function reasons(
  refused: readonly FileUploadRefusal[],
  words: FileUploadLabels,
  rules: FileUploadRules,
): string[] {
  const named = refused.length > NAMED ? NAMED - 1 : refused.length;
  const all = refused
    .slice(0, named)
    .map(({ file, problem }) => words.refused(file.name, problem, rules));
  return refused.length > named ? [...all, words.moreRefused(refused.length - named)] : all;
}

export interface FileUploadTriggerOwnProps {
  /** How much the button stands out. Default `"outline"`. */
  variant?: ButtonProps["variant"] | undefined;
}

export type FileUploadTriggerProps = Omit<ButtonProps, "variant"> & FileUploadTriggerOwnProps;

/** The button that opens the file dialog. It works without a dropzone too. */
export const FileUploadTrigger = forwardRef<HTMLElement, FileUploadTriggerProps>(
  function FileUploadTrigger(
    { variant = "outline", disabled, onClick, children, "aria-describedby": ownText, ...props },
    ref,
  ) {
    const { size, many, files, words, open, describedBy, ...upload } =
      useUpload("FileUploadTrigger");
    const rulesId = useContext(RulesContext);
    return (
      <Button
        ref={ref}
        data-slot="file-upload-trigger"
        variant={variant}
        size={size}
        disabled={disabled || upload.disabled}
        aria-describedby={[ownText, rulesId, describedBy].filter(Boolean).join(" ") || undefined}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) open();
        }}
        {...props}
      >
        {children ?? (!many && files.length > 0 ? words.replace : words.choose(many))}
      </Button>
    );
  },
);

export interface FileUploadDropzoneOwnProps {
  /**
   * A tall area, one compact row, or `"page"`: nothing until files are held above the window, and then
   * all of it takes them. Default `"area"`.
   */
  variant?: "area" | "compact" | "page" | undefined;
  /** What stands in it, in place of the icon, the words, the button and the rules. */
  children?: ReactNode | undefined;
}

export type FileUploadDropzoneProps = FileUploadDropzoneOwnProps &
  Omit<PartProps<"div">, "children">;

const areaSizes: Record<Size, string> = {
  sm: "gap-2 p-(--glowyx-file-upload-pad,--spacing(4)) text-[0.8125rem]/5",
  md: "gap-3 p-(--glowyx-file-upload-pad,--spacing(6)) text-sm/5",
  lg: "gap-4 p-(--glowyx-file-upload-pad,--spacing(10)) text-base/6",
};

const rowSizes: Record<Size, string> = {
  sm: "gap-x-2.5 gap-y-2 p-(--glowyx-file-upload-pad,--spacing(2)) text-[0.8125rem]/5",
  md: "gap-x-3 gap-y-2 p-(--glowyx-file-upload-pad,--spacing(3)) text-sm/5",
  lg: "gap-x-4 gap-y-3 p-(--glowyx-file-upload-pad,--spacing(4)) text-base/6",
};

const held =
  "border-primary border-solid bg-[color-mix(in_oklab,--theme(--color-primary)_8%,--theme(--color-background))] shadow-[0_0_1.5rem_color-mix(in_oklab,var(--primary)_calc(var(--glow-dark,0)*32%),transparent)] forced-colors:border-[Highlight]";
const heldWrong =
  "border-destructive border-solid bg-[color-mix(in_oklab,--theme(--color-destructive)_6%,--theme(--color-background))]";

const interactive = "a,button,input,select,textarea,label,summary";

/** Takes files that are dropped on it, or pasted while the focus is in the File Upload. */
export const FileUploadDropzone = forwardRef<HTMLElement, FileUploadDropzoneProps>(
  function FileUploadDropzone({ variant = "area", children, ...props }, ref) {
    const { size, many, accept, folders, words, rules, root, disabled, invalid, open, add } =
      useUpload("FileUploadDropzone");
    const id = useId();
    const isPage = variant === "page";
    // The list and the button take a drop too, so that nobody has to aim.
    const { over, fits } = useFileDrop(isPage ? "page" : root, {
      accept,
      folders,
      paste: true,
      enabled: !disabled,
      onFiles: (files, { refused }) => add(files, refused),
    });
    const isWrong = over && fits === false;
    const isRow = variant === "compact";
    // Not the area as a whole: its button fades by itself.
    const faded = disabled && "opacity-50 forced-colors:opacity-100";

    const line = (
      <span
        data-slot="file-upload-line"
        className={cn(
          "font-medium",
          faded,
          isWrong && "text-destructive",
          // A phone has nothing to drop.
          !over && "[@media(hover:none)_and_(pointer:coarse)]:hidden",
        )}
      >
        {isWrong ? words.wrongType : over ? words.release(many) : words.drop(many)}
      </span>
    );
    const icon = (
      <IconTile
        shape="circle"
        size={size}
        tone={isWrong ? "error" : over ? "brand" : "default"}
        className={cn("transition-colors duration-150 motion-reduce:transition-none", faded)}
      >
        <UploadIcon />
      </IconTile>
    );
    const allowed = rules && (
      <span
        id={id}
        data-slot="file-upload-rules"
        className={cn("text-muted-foreground text-xs/4", faded)}
        suppressHydrationWarning
      >
        {rules}
      </span>
    );

    const zone = usePart(
      "div",
      "file-upload-dropzone",
      isPage
        ? "pointer-events-none fixed inset-0 z-50 flex bg-background/80 p-4 sm:p-6"
        : cn(
            "flex min-w-0 rounded-(--glowyx-file-upload-radius,--theme(--radius-lg)) border border-input border-dashed bg-background wrap-anywhere",
            "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
            isRow
              ? ["flex-wrap items-center text-start", rowSizes[size]]
              : ["flex-col items-center justify-center text-center", areaSizes[size]],
            invalid &&
              "border-destructive ring-(length:--glowyx-ring-width,3px) ring-destructive/25 forced-colors:border-2",
            over && (isWrong ? heldWrong : held),
            disabled
              ? "cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:border-[GrayText] forced-colors:text-[GrayText]"
              : "cursor-(--glowyx-cursor-action,pointer) hover:bg-[color-mix(in_oklab,--theme(--color-foreground)_2%,--theme(--color-background))]",
          ),
      {
        ...props,
        children: isPage ? (
          <span
            data-slot="file-upload-page"
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-3 rounded-(--glowyx-file-upload-radius,--theme(--radius-lg)) border-2 text-center text-base/6",
              isWrong ? heldWrong : held,
            )}
          >
            {children ?? (
              <>
                {icon}
                {line}
              </>
            )}
          </span>
        ) : (
          <RulesContext.Provider value={children === undefined && rules ? id : undefined}>
            {children ??
              (isRow ? (
                <>
                  {icon}
                  <span
                    data-slot="file-upload-words"
                    className="flex min-w-[min(8rem,100%)] flex-1 flex-col gap-0.5"
                  >
                    {line}
                    {allowed}
                  </span>
                  <FileUploadTrigger />
                </>
              ) : (
                <>
                  {icon}
                  {line}
                  <FileUploadTrigger />
                  {allowed}
                </>
              ))}
          </RulesContext.Provider>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      {
        "data-variant": variant,
        "data-size": size,
        "data-over": over ? "" : undefined,
        "data-disabled": disabled ? "" : undefined,
        "data-invalid": invalid ? "" : undefined,
        // Seen by nobody but who drags with a pointer.
        ...(isPage && { "aria-hidden": true }),
        // For the pointer alone: the button is there for everybody.
        onClick: ({ target, currentTarget }: MouseEvent<HTMLElement>) => {
          const inside = currentTarget.contains(target as Node);
          if (inside && !disabled && !(target as Element).closest(interactive)) open();
        },
      },
    );
    return isPage && !over ? null : zone;
  },
);

export interface FileUploadListOwnProps {
  /** Rows, or tiles with a picture above the name. Default `"list"`. */
  layout?: "list" | "grid" | undefined;
  /** Draws one file: return a FileUploadItem. */
  children?: ((file: UploadFile) => ReactNode) | undefined;
}

export type FileUploadListProps = FileUploadListOwnProps & Omit<PartProps<"ul">, "children">;

const tiles: Record<Size, string> = {
  sm: "grid-cols-[repeat(auto-fill,minmax(min(6rem,100%),1fr))]",
  md: "grid-cols-[repeat(auto-fill,minmax(min(7.5rem,100%),1fr))]",
  lg: "grid-cols-[repeat(auto-fill,minmax(min(8.5rem,100%),1fr))]",
};

/** The files, with their state. It draws nothing while there are none. */
export const FileUploadList = forwardRef<HTMLUListElement, FileUploadListProps>(
  function FileUploadList({ layout = "list", children, ...props }, ref) {
    const { files, words, size } = useUpload("FileUploadList");
    const list = usePart(
      "ul",
      "file-upload-list",
      cn(
        "min-w-0",
        layout === "grid"
          ? ["grid gap-(--glowyx-file-upload-gap,--spacing(3))", tiles[size]]
          : "flex flex-col gap-(--glowyx-file-upload-gap,--spacing(2))",
      ),
      {
        ...props,
        children: files.map((file) => (
          <Fragment key={file.id}>
            {children ? children(file) : <FileUploadItem file={file} />}
          </Fragment>
        )),
      },
      ref as ForwardedRef<HTMLElement>,
      { "aria-label": words.list, "data-layout": layout },
    );
    if (files.length === 0) return null;
    return <LayoutContext.Provider value={layout}>{list}</LayoutContext.Provider>;
  },
);

export interface FileUploadItemOwnProps {
  /** The file, as FileUploadList hands it over. */
  file: UploadFile;
  /** A layout of your own, from FileUploadItemPreview, FileUploadItemProgress, FileUploadItemActions and whatever you like. */
  children?: ReactNode | undefined;
}

export type FileUploadItemProps = FileUploadItemOwnProps &
  Omit<
    FileItemProps,
    | "name"
    | "bytes"
    | "type"
    | "src"
    | "state"
    | "progress"
    | "error"
    | "layout"
    | "labels"
    | "onRemove"
    | "onRetry"
    | "children"
  >;

/** The address of its picture: the one given, that of the chosen file itself, or on the server. */
const usePreview = (file: UploadFile) =>
  useObjectUrl(file.preview ?? (isImage(file) ? (file.file ?? file.url) : undefined));

const itemWords = ({ words }: Shared, file: UploadFile): Partial<FileItemLabels> =>
  statusOf(file) === "uploading" ? { ...words.item, remove: words.cancel } : words.item;

/** One file of the list, as a File Item in an `li`. */
export const FileUploadItem = forwardRef<HTMLDivElement, FileUploadItemProps>(
  function FileUploadItem({ file, children, className, ...props }, ref) {
    const upload = useUpload("FileUploadItem");
    const layout = useContext(LayoutContext);
    const src = usePreview(file);
    const { retry } = upload;
    if (children !== undefined) {
      return (
        <OwnItem {...(props as object)} ref={ref} file={file} className={className}>
          {children}
        </OwnItem>
      );
    }
    const status = statusOf(file);
    return (
      <FileItem
        ref={ref}
        render={<li />}
        size={upload.size}
        locale={upload.locale}
        disabled={upload.disabled}
        detail={retry && file.file && status === "ready" ? upload.words.waiting : undefined}
        // In another tab, or what is in the form would be gone.
        nameRender={
          file.url && !runsScript(file.url) && status !== "uploading" ? (
            // biome-ignore lint/a11y/useAnchorContent: File Item puts the name in it
            <a href={file.url} target="_blank" rel="noreferrer" />
          ) : undefined
        }
        {...props}
        name={file.name}
        bytes={file.size}
        type={file.type}
        src={src}
        state={status}
        progress={file.progress}
        error={file.error}
        layout={layout === "grid" ? "tile" : "row"}
        className={cn(layout === "grid" && "w-full", className)}
        labels={itemWords(upload, file)}
        onRemove={() => upload.remove(file)}
        onRetry={retry && file.file ? () => retry(file) : undefined}
      />
    );
  },
);

/** An item with a layout of the caller's. What File Item says by itself is said here. */
const OwnItem = forwardRef<HTMLElement, PartProps<"li"> & { file: UploadFile }>(function OwnItem(
  { file, children, ...props },
  ref,
) {
  const { words } = useUpload("FileUploadItem");
  const { announce, region } = useAnnounce();
  const status = statusOf(file);
  const before = useRef(status);
  const { uploaded = "Uploaded", failed = "Upload failed" } = words.item;
  useEffect(() => {
    if (before.current === status) return;
    before.current = status;
    if (status === "done") announce(`${file.name}: ${uploaded}`);
    if (status === "error") announce(`${file.name}: ${file.error ?? failed}`);
  });
  const item = usePart(
    "li",
    "file-upload-item",
    "relative flex min-w-0 items-center gap-3 rounded-(--glowyx-file-upload-radius,--theme(--radius-lg)) border border-border bg-card p-2.5 text-card-foreground text-sm wrap-anywhere focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2 data-[state=error]:border-destructive",
    {
      ...props,
      children: (
        <>
          {children}
          {region}
        </>
      ),
    },
    ref,
    { "data-state": status },
  );
  return <ItemContext.Provider value={file}>{item}</ItemContext.Provider>;
});

export type FileUploadItemPreviewProps = Omit<FileThumbProps, "name" | "type" | "src">;

/** The picture of the file, or the icon of its kind. */
export const FileUploadItemPreview = forwardRef<HTMLSpanElement, FileUploadItemPreviewProps>(
  function FileUploadItemPreview(props, ref) {
    const file = useItem("FileUploadItemPreview");
    const src = usePreview(file);
    return <FileThumb ref={ref} {...props} name={file.name} type={file.type} src={src} />;
  },
);

export type FileUploadItemProgressProps = Omit<ProgressProps, "value">;

/** The bar while the file is on its way, and nothing before and after. */
export const FileUploadItemProgress = forwardRef<HTMLDivElement, FileUploadItemProgressProps>(
  function FileUploadItemProgress(props, ref) {
    const { words, locale } = useUpload("FileUploadItemProgress");
    const file = useItem("FileUploadItemProgress");
    if (statusOf(file) !== "uploading") return null;
    const label = words.item.progress?.(file.name) ?? `Uploading ${file.name}`;
    return (
      <Progress
        ref={ref}
        aria-label={label}
        locale={locale}
        {...props}
        value={file.progress ?? null}
      />
    );
  },
);

export interface FileUploadItemActionsOwnProps {
  /** Buttons of your own, before those to try again and to remove. */
  children?: ReactNode | undefined;
}

export type FileUploadItemActionsProps = FileUploadItemActionsOwnProps & PartProps<"span">;

/** The buttons to try again, after a failed upload, and to remove the file. */
export const FileUploadItemActions = forwardRef<HTMLSpanElement, FileUploadItemActionsProps>(
  function FileUploadItemActions({ children, ...props }, ref) {
    const upload = useUpload("FileUploadItemActions");
    const file = useItem("FileUploadItemActions");
    const {
      retry: again = (name: string) => `Try ${name} again`,
      remove = (name: string) => `Remove ${name}`,
    } = itemWords(upload, file);
    const { retry } = upload;
    const button = { size: "sm", variant: "ghost", disabled: upload.disabled } as const;
    return usePart(
      "span",
      "file-upload-item-actions",
      "ms-auto flex shrink-0 items-center",
      {
        ...props,
        children: (
          <>
            {children}
            {retry && file.file && statusOf(file) === "error" && (
              <IconButton
                {...button}
                data-slot="file-item-retry"
                label={again(file.name)}
                onClick={({ currentTarget: pressed }) => {
                  // This button goes. Not to the one beside it: a second Enter would remove the file.
                  const item = pressed.closest<HTMLElement>("[data-slot=file-upload-item]");
                  if (item && activeIn(pressed) === pressed) {
                    item.tabIndex = -1;
                    item.focus({ preventScroll: true });
                  }
                  retry(file);
                }}
              >
                <RotateCwIcon />
              </IconButton>
            )}
            <IconButton
              {...button}
              data-slot="file-item-remove"
              label={remove(file.name)}
              onClick={() => upload.remove(file)}
            >
              <XIcon />
            </IconButton>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type FileUploadClearProps = FileUploadTriggerProps;

/** Removes all files. It draws nothing while there are none. */
export const FileUploadClear = forwardRef<HTMLElement, FileUploadClearProps>(
  function FileUploadClear(
    { variant = "ghost", size = "sm", disabled, onClick, children, ...props },
    ref,
  ) {
    const { files, words, clear, ...upload } = useUpload("FileUploadClear");
    if (files.length === 0) return null;
    return (
      <Button
        ref={ref}
        data-slot="file-upload-clear"
        variant={variant}
        size={size}
        disabled={disabled || upload.disabled}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) clear();
        }}
        {...props}
      >
        {children ?? words.clear}
      </Button>
    );
  },
);
