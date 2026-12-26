"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  CheckIcon,
  FolderIcon,
  ImageOffIcon,
  ImagesIcon,
  InfoIcon,
  SearchXIcon,
  UploadIcon,
} from "lucide-react";
import {
  createContext,
  type FocusEventHandler,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  type RefCallback,
  type RefObject,
  useContext,
  useDeferredValue,
  useEffect,
  useId,
  useInsertionEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFileDrop } from "../../hooks/use-file-drop.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useImageStatus } from "../../hooks/use-image-status.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRovingFocus } from "../../hooks/use-roving-focus.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { fileKind } from "../../lib/file-kind.js";
import { acceptsFile, checkFiles, type FileProblem } from "../../lib/file-rules.js";
import { formatBytes } from "../../lib/file-size.js";
import { findText } from "../../lib/find-text.js";
import { handFocusOn } from "../../lib/hand-focus-on.js";
import { formatClock, spokenTime } from "../../lib/media-time.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button } from "./button.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  type DialogContentProps,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
  type DialogTriggerProps,
} from "./dialog.js";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "./empty-state.js";
import { FileItem, type FileItemLabels } from "./file-item.js";
import { FileTypeIcon } from "./file-type-icon.js";
import { FormValue, type FormValueField } from "./form-value.js";
import { IconButton } from "./icon-button.js";
import { InlineMessage } from "./inline-message.js";
import { Listbox, ListboxItem } from "./listbox.js";
import { LoadMore, type LoadMoreLabels } from "./load-more.js";
import { SearchField } from "./search-field.js";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Skeleton } from "./skeleton.js";
import { Toggle } from "./toggle.js";

type Size = "sm" | "md" | "lg";
type Layout = "grid" | "list";

export type MediaKind = "image" | "video" | "audio" | "file";

/** One file of the library. */
export interface MediaAsset {
  id: string;
  /** Its address. */
  src: string;
  /** Its name with the ending. */
  name: string;
  /** Default: what the MIME type or the name's ending says. */
  kind?: MediaKind | undefined;
  /** Its MIME type. */
  type?: string | undefined;
  /** What the picture shows. It is searched too, and a screen reader reads it after the name. */
  alt?: string | undefined;
  /** In px. */
  width?: number | undefined;
  /** In px. */
  height?: number | undefined;
  /** How long it plays, in seconds. */
  duration?: number | undefined;
  /** Its size in bytes. */
  bytes?: number | undefined;
  /** The address of a small picture of it. Default: `src` for a picture, and an icon for all else. */
  preview?: string | undefined;
  /** The id of the folder that it is in. */
  folder?: string | undefined;
}

export interface MediaFolder {
  id: string;
  name: string;
  /** How many files are in it. */
  count?: number | undefined;
}

/** The ids with `multiple`, in the order they were chosen, else one id or `null`. */
export type MediaPickerValue<Multiple extends boolean = false> = Multiple extends true
  ? readonly string[]
  : string | null;

/** What `onUpload` gets for each file. */
export interface MediaUploadTask {
  file: File;
  /** Stops the upload when somebody cancels it or the picker goes. Hand it on to the request. */
  signal: AbortSignal;
  /** Tells how much has arrived, from 0 to 100. Without a call the bar only says that it goes on. */
  onProgress: (percent: number) => void;
}

export interface MediaPickerLabels {
  /** On the button that opens it. Default "Choose media". */
  trigger: string;
  /** The window's title. Default "Choose media". */
  title: string;
  /** Default "Search media". */
  search: string;
  /** Default "Clear search". */
  clearSearch: string;
  /** What a search has found, for screen readers. Default "12 results". */
  found: (count: number) => string;
  /** The name of the folders. Default "Folders". */
  folders: string;
  /** Default "All folders". */
  allFolders: string;
  /** The name of the choice of kinds. Default "Kind of file". */
  kinds: string;
  /** Default "All", "Pictures", "Videos", "Audio" and "Files". */
  kind: (kind: MediaKind | "all") => string;
  /** The kind of one file. Default "Picture", "Video", "Audio" and "File". */
  oneOf: (kind: MediaKind) => string;
  /** Default "Upload". */
  upload: string;
  /** The name of the list of uploads. Default "Uploads". */
  uploads: string;
  /** Said once a file has arrived. Default "Harbour.jpg uploaded". */
  uploaded: (name: string) => string;
  /** Default "Cancel the upload of Harbour.jpg". */
  cancelUpload: (name: string) => string;
  /** Default "Waiting". */
  waiting: string;
  /** While files are held above it. Default "Let go to upload". */
  release: string;
  /** While files are held above it that don't fit. Default "This type of file can't be added here". */
  wrongType: string;
  /** Why a file wasn't taken. Default "Film.mov is too large. The limit is 10 MB." */
  refused: (name: string, problem: FileProblem, maxSize: string) => string;
  /** After the first of them. Default "7 more files were not added." */
  moreRefused: (count: number) => string;
  /** The name of the files to choose from. Default "Media". */
  list: string;
  /** Default "Loading media". */
  loading: string;
  /** How many are chosen, of how many that may be. Default "3 chosen", "3 of 6 chosen", "Nothing chosen". */
  chosen: (count: number, max: number | undefined) => string;
  /** Once no more may be chosen. Default "6 of 6 chosen. Take one away to choose another." */
  full: (max: number) => string;
  /** Default "Show chosen". */
  onlyChosen: string;
  /** Default "Clear". */
  clear: string;
  /** Chosen files that the library no longer has. Default "1 chosen file is no longer there." */
  missing: (count: number) => string;
  /** Default "Take it away", or "Take them away". */
  dropMissing: (count: number) => string;
  /** The facts of one file. Default "Details". */
  details: string;
  /** Default "Choose a file to see more of it." */
  detailsHint: string;
  /** Default "Size". */
  dimensions: string;
  /** Default "Length". */
  duration: string;
  /** Default "File size". */
  bytes: string;
  /** Default "Description". */
  alt: string;
  /** With no files at all. Default "No media yet". */
  empty: string;
  /** Below it, where files can be uploaded. Default "Upload a file, or drop it here." */
  emptyHint: string;
  /** When the search or a filter leaves none. Default "Nothing found". */
  none: string;
  /** Default "Try another word, or look at everything." */
  noneHint: string;
  /** Default "Show everything". */
  showAll: string;
  /** Default "The media didn't load". */
  failed: string;
  /** Default "Try again". */
  retry: string;
  /** Default "Cancel". */
  cancel: string;
  /** Default "Use", "Use 3 files", or "Use none". */
  use: (count: number) => string;
  /** The words below the files when there are more. See Load More. */
  more: Partial<LoadMoreLabels>;
  /** The words of a file on its way. See File Item. */
  item: Partial<FileItemLabels>;
}

const plurals = { all: "All", image: "Pictures", video: "Videos", audio: "Audio", file: "Files" };
const singles = { image: "Picture", video: "Video", audio: "Audio", file: "File" };

const english: MediaPickerLabels = {
  trigger: "Choose media",
  title: "Choose media",
  search: "Search media",
  clearSearch: "Clear search",
  found: (count) => `${count} ${count === 1 ? "result" : "results"}`,
  folders: "Folders",
  allFolders: "All folders",
  kinds: "Kind of file",
  kind: (kind) => plurals[kind],
  oneOf: (kind) => singles[kind],
  upload: "Upload",
  uploads: "Uploads",
  uploaded: (name) => `${name} uploaded`,
  cancelUpload: (name) => `Cancel the upload of ${name}`,
  waiting: "Waiting",
  release: "Let go to upload",
  wrongType: "This type of file can't be added here",
  refused: (name, problem, maxSize) => {
    if (problem === "too-large") return `${name} is too large. The limit is ${maxSize}.`;
    if (problem === "too-small") return `${name} is empty.`;
    if (problem === "duplicate") return `${name} is on its way already.`;
    return `${name} is not a type of file that can be added here.`;
  },
  moreRefused: (count) => `${count} more ${count === 1 ? "file was" : "files were"} not added.`,
  list: "Media",
  loading: "Loading media",
  chosen: (count, max) => {
    if (max !== undefined) return `${count} of ${max} chosen`;
    return count === 0 ? "Nothing chosen" : `${count} chosen`;
  },
  full: (max) => `${max} of ${max} chosen. Take one away to choose another.`,
  onlyChosen: "Show chosen",
  clear: "Clear",
  missing: (count) =>
    count === 1
      ? "1 chosen file is no longer there."
      : `${count} chosen files are no longer there.`,
  dropMissing: (count) => (count === 1 ? "Take it away" : "Take them away"),
  details: "Details",
  detailsHint: "Choose a file to see more of it.",
  dimensions: "Size",
  duration: "Length",
  bytes: "File size",
  alt: "Description",
  empty: "No media yet",
  emptyHint: "Upload a file, or drop it here.",
  none: "Nothing found",
  noneHint: "Try another word, or look at everything.",
  showAll: "Show everything",
  failed: "The media didn't load",
  retry: "Try again",
  cancel: "Cancel",
  use: (count) => (count === 0 ? "Use none" : count === 1 ? "Use" : `Use ${count} files`),
  more: {},
  item: {},
};

const ORDER: readonly MediaKind[] = ["image", "video", "audio", "file"];
/** How many are drawn at first, and how many more each time. */
const STEP = 120;
/** How many files are uploaded at the same time. */
const AT_ONCE = 3;
/** How long people have to stop typing until a server is asked, in milliseconds. */
const PAUSE = 300;
/** Of the files that weren't taken so many lines are drawn. With more, the last one counts the rest. */
const NAMED = 3;

const nobody: readonly string[] = [];

function kindOf({ kind, name, type }: MediaAsset): MediaKind {
  if (kind) return kind;
  const known = fileKind(name, type);
  return known === "image" || known === "video" || known === "audio" ? known : "file";
}

/** What went wrong, if somebody wrote it for people. The browser's own errors, "Failed to fetch", aren't. */
function messageOf(error: unknown): string | undefined {
  if (!(error instanceof Error) || error instanceof TypeError) return undefined;
  if (typeof DOMException === "function" && error instanceof DOMException) return undefined;
  return error.message || undefined;
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/* What is chosen */

type RawValue = string | null | readonly string[];

export interface MediaPickerBrowserOwnProps<Multiple extends boolean = false> {
  /** The files to choose from. With `mode="server"` those that the server has found. */
  assets: readonly MediaAsset[];
  /** What is chosen, when you keep it yourself. */
  value?: MediaPickerValue<Multiple> | undefined;
  /** What is chosen at the start, and after a reset of the form. Default `null`, or `[]`. */
  defaultValue?: MediaPickerValue<Multiple> | undefined;
  /** Runs with the ids, and with the files themselves as far as they are known. */
  onValueChange?: ((value: MediaPickerValue<Multiple>, assets: MediaAsset[]) => void) | undefined;
  /** Whether several can be chosen. Default `false`. */
  multiple?: Multiple | undefined;
  /** The most that can be chosen, with `multiple`. */
  max?: number | undefined;
  /** Chosen files that aren't in `assets`, as when a server gives one page at a time. */
  known?: readonly MediaAsset[] | undefined;
  /**
   * The only kinds that can be chosen and uploaded, such as `["image"]`. Name them with
   * `mode="server"`, which shows a choice of kinds only then. Default: all that are there.
   */
  kinds?: readonly MediaKind[] | undefined;
  /** The folders, each with a line at the side. Without them there is no such list. */
  folders?: readonly MediaFolder[] | undefined;
  /**
   * `"client"` searches and filters `assets` here. `"server"` draws them as they are: ask your server
   * in `onQueryChange`, `onKindChange` and `onFolderChange`. Default `"client"`.
   */
  mode?: "client" | "server" | undefined;
  /** What is searched for, when you keep it yourself. */
  query?: string | undefined;
  /** Runs with another search: at each letter, or after a pause with `mode="server"`. */
  onQueryChange?: ((query: string) => void) | undefined;
  /** The kind that is shown, when you keep it yourself. */
  kind?: MediaKind | "all" | undefined;
  onKindChange?: ((kind: MediaKind | "all") => void) | undefined;
  /** The id of the folder that is shown, when you keep it yourself, or `null` for all. */
  folder?: string | null | undefined;
  onFolderChange?: ((folder: string | null) => void) | undefined;
  /** While files are fetched. Without any it draws grey tiles, else it dims those that are there. Default `false`. */
  loading?: boolean | undefined;
  /** What went wrong while they were fetched: `true`, or a sentence for people. */
  error?: ReactNode | undefined;
  /** Adds a button to try again beside the `error`. */
  onRetry?: (() => void) | undefined;
  /** Whether the server has more files. Default `false`. */
  hasMore?: boolean | undefined;
  /** Fetches more as people come near the end, and settles once they are in `assets`. */
  onLoadMore?: ((options: { signal: AbortSignal }) => Promise<unknown>) | undefined;
  /** How many files the search and the filters find in all, with `mode="server"`. */
  total?: number | undefined;
  /**
   * Uploads one file and gives the new asset, which is chosen at once, unless only one is wanted and
   * people have chosen another in the meantime. When it rejects, the file can be tried again, and the
   * message of an `Error` you throw is shown. Without it nothing can be uploaded.
   */
  onUpload?: ((task: MediaUploadTask) => Promise<MediaAsset>) | undefined;
  /** What can be uploaded, as an input's `accept` says it. Default: what fits the `kinds`. */
  accept?: string | undefined;
  /** The most bytes that an upload may have: `10_000_000` is 10 MB. */
  maxSize?: number | undefined;
  /** Tiles beside each other, or rows with the facts of each file. Default `"grid"`. */
  layout?: Layout | undefined;
  /** How large the tiles and the rows are. Default `"md"`. */
  size?: Size | undefined;
  /** Whether the facts of the file that people are on are shown. Default `true`. */
  details?: boolean | undefined;
  /**
   * Draws the picture of a file, as your framework's image, or a player in the details. For
   * `undefined` it draws its own. Keep the function the same between renders, or all are drawn again.
   */
  renderPicture?: ((asset: MediaAsset, place: "tile" | "details") => ReactNode) | undefined;
  /** What stands below the facts, such as a field for the description or a button to delete it. */
  renderDetails?: ((asset: MediaAsset) => ReactNode) | undefined;
  /** How sizes and times are written. Default: the reader's own language. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for a page in another language. */
  labels?: Partial<MediaPickerLabels> | undefined;
}

type LibraryProps = MediaPickerBrowserOwnProps<boolean>;

/** The value as a list, which stays the same as long as what is in it does. */
function useIds(value: RawValue): readonly string[] {
  return useMemo(() => {
    if (value === null) return nobody;
    return typeof value === "string" ? [value] : value;
  }, [value]);
}

/** A setter that builds on what was last asked for: two uploads may end between two renders. */
function useChange(
  ids: readonly string[],
  set: (next: readonly string[]) => void,
): (make: (last: readonly string[]) => readonly string[]) => void {
  const latest = useRef(ids);
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);
  useInsertionEffect(() => {
    latest.current = ids;
  });
  return useStableCallback((make: (last: readonly string[]) => readonly string[]) => {
    const next = make(latest.current);
    if (next === latest.current) return;
    latest.current = next;
    set(next);
    // An owner who refuses may not render, and what was asked for would count for ever.
    renderAgain();
  });
}

/* What is on its way */

interface Upload {
  id: string;
  file: File;
  state: "ready" | "uploading" | "error";
  progress?: number | null | undefined;
  error?: string | undefined;
}

interface Refusal {
  name: string;
  problem: FileProblem;
}

let made = 0;

function useUploads(
  send: LibraryProps["onUpload"],
  rules: { accept: string | undefined; maxSize: number | undefined },
  onDone: (asset: MediaAsset, name: string) => void,
) {
  const [uploads, setUploads] = useState<readonly Upload[]>([]);
  const [refused, setRefused] = useState<readonly Refusal[]>([]);
  const running = useRef(new Map<string, AbortController>());
  const done = useStableCallback(onDone);

  const patch = (id: string, changes: Partial<Upload>) =>
    setUploads((all) => all.map((each) => (each.id === id ? { ...each, ...changes } : each)));
  const drop = (id: string) => setUploads((all) => all.filter((each) => each.id !== id));

  const start = ({ id, file }: Upload) => {
    const task = new AbortController();
    const { signal } = task;
    running.current.set(id, task);
    let last: number | null = null;
    const onProgress = (percent: number) => {
      const next = Math.round(percent);
      if (next === last || signal.aborted) return;
      last = next;
      patch(id, { progress: next });
    };
    patch(id, { state: "uploading", progress: null, error: undefined });
    new Promise<MediaAsset | undefined>((resolve) =>
      resolve(send?.({ file, signal, onProgress })),
    ).then(
      (asset) => {
        if (signal.aborted) return;
        running.current.delete(id);
        drop(id);
        if (asset) done(asset, file.name);
      },
      (error) => {
        if (signal.aborted) return;
        running.current.delete(id);
        patch(id, { state: "error", error: messageOf(error) });
      },
    );
  };

  // After every render: the next one takes the place of one that has ended.
  useEffect(() => {
    for (const each of uploads) {
      if (running.current.size >= AT_ONCE) return;
      if (each.state === "ready" && !running.current.has(each.id)) start(each);
    }
  });
  useEffect(() => {
    const tasks = running.current;
    return () => {
      for (const task of tasks.values()) task.abort();
      tasks.clear();
    };
  }, []);

  return {
    uploads,
    refused,
    add(files: readonly File[], others: readonly File[] = []) {
      const going = uploads.filter(({ state }) => state !== "error");
      const result = checkFiles(files, { ...rules, current: going.map(({ file }) => file) });
      setRefused([
        ...result.refused.map(({ file, problem }) => ({ name: file.name, problem })),
        ...others.map(({ name }) => ({ name, problem: "type" as const })),
      ]);
      const next = result.accepted.map((file): Upload => {
        made += 1;
        return { id: `upload-${made}`, file, state: "ready" };
      });
      if (next.length === 0) return;
      // One that failed and is sent anew stands there once.
      const isAnew = (file: File) =>
        checkFiles([file], { current: result.accepted }).refused.length > 0;
      setUploads((all) => [
        ...all.filter(({ state, file }) => state !== "error" || !isAnew(file)),
        ...next,
      ]);
    },
    forgetRefused: () => setRefused([]),
    cancel(id: string) {
      running.current.get(id)?.abort();
      running.current.delete(id);
      drop(id);
    },
    retry: (id: string) => patch(id, { state: "ready", error: undefined }),
  };
}

/* The library */

const endings: Partial<Record<MediaKind, string>> = {
  image: "image/*",
  video: "video/*",
  audio: "audio/*",
};

/** What an input takes for these kinds. Anything, once other files are among them. */
function acceptOf(kinds: readonly MediaKind[] | undefined): string | undefined {
  if (!kinds || kinds.length === 0 || kinds.includes("file")) return undefined;
  return kinds.map((kind) => endings[kind]).join(",");
}

/** Whether the name and the description hold every word that is searched for. */
function holds({ name, alt = "" }: MediaAsset, words: readonly string[]): boolean {
  const text = `${name} ${alt}`;
  return words.every((word) => findText(text, [word], { limit: 1 }).length > 0);
}

/** All that the search, the filters and the uploads come to. It lives on while the window is closed. */
function useLibrary(
  props: LibraryProps,
  chosen: readonly string[],
  /** Whether an upload is chosen as soon as it is there. */
  takesUploads: boolean,
  set: (next: readonly string[], files: MediaAsset[]) => void,
) {
  const {
    assets,
    multiple = false,
    max: ownMax,
    known,
    kinds: ownKinds,
    folders,
    mode = "client",
    loading = false,
    error,
    hasMore = false,
    onLoadMore,
    total,
    onUpload,
    accept: ownAccept,
    maxSize,
    layout = "grid",
    size = "md",
    details = true,
    renderPicture,
    renderDetails,
    onRetry,
    locale: ownLocale,
    labels,
  } = props;
  const words = { ...english, ...labels };
  const locale = useFormatLocale(ownLocale);
  const isServer = mode === "server";
  const { announce, region } = useAnnounce();

  const [query, setQuery] = useControllableState({
    value: props.query,
    defaultValue: "",
    onValueChange: props.onQueryChange,
    name: "query",
  });
  const [kind, setKind] = useControllableState<MediaKind | "all">({
    value: props.kind,
    defaultValue: "all",
    onValueChange: props.onKindChange,
    name: "kind",
  });
  const [folder, setFolder] = useControllableState<string | null>({
    value: props.folder,
    defaultValue: null,
    onValueChange: props.onFolderChange,
    name: "folder",
  });
  // The field's own text is ahead of the search while a server waits for a pause. Another search from
  // outside replaces it, and an answer to our own doesn't: people may have typed on.
  const [typed, setTyped] = useState({ text: query, asked: query, seen: query });
  if (typed.seen !== query) {
    setTyped(
      typed.asked === query
        ? { ...typed, seen: query }
        : { text: query, asked: query, seen: query },
    );
  }

  const [added, setAdded] = useState<readonly MediaAsset[]>([]);
  /** Chosen files as they were last seen: a server may not send them with the next search. */
  const [kept, setKept] = useState<ReadonlyMap<string, MediaAsset>>(() => {
    // Whole from the start: a state that is set while the first drawing goes on makes React 18 draw once
    // more, and then in the language of the browser, while the page still has that of the server.
    const all = new Map([...(known ?? []), ...assets].map((asset) => [asset.id, asset]));
    return new Map([...all].filter(([id]) => chosen.includes(id)));
  });

  // From then on the owner says whether it is there: one that is deleted would come back otherwise.
  const owned = useMemo(() => new Set(assets.map(({ id }) => id)), [assets]);
  if (added.some(({ id }) => owned.has(id))) setAdded(added.filter(({ id }) => !owned.has(id)));

  const kindList = ownKinds?.join();
  const { every, byId } = useMemo(() => {
    const only = kindList?.split(",");
    const all = [...added.filter(({ id }) => !owned.has(id)), ...assets];
    const fitting = only ? all.filter((asset) => only.includes(kindOf(asset))) : all;
    return {
      every: fitting,
      byId: new Map([...(known ?? []), ...all].map((asset) => [asset.id, asset])),
    };
  }, [assets, owned, added, known, kindList]);

  const news = chosen.filter((id) => byId.has(id) && kept.get(id) !== byId.get(id));
  if (news.length > 0) {
    setKept(new Map([...kept, ...news.map((id) => [id, byId.get(id) as MediaAsset] as const)]));
  }
  const find = (id: string) => byId.get(id) ?? kept.get(id);
  /** What has just been uploaded: it is told about before the next render knows it. */
  const arrived = useRef(new Map<string, MediaAsset>());
  const filesOf = useStableCallback((ids: readonly string[]) =>
    ids.flatMap((id) => find(id) ?? arrived.current.get(id) ?? []),
  );
  const change = useChange(chosen, (next) => set(next, filesOf(next)));
  // Another page of a server may still have it, so only a list that is whole can tell.
  const missing =
    isServer || loading || error || hasMore ? nobody : chosen.filter((id) => !byId.has(id));

  /** The chosen ones as they were when somebody asked for them: one taken away stays in its place. */
  const [only, setOnly] = useState<readonly string[] | null>(null);
  const wanted = useDeferredValue(query);
  const matching = useMemo(() => {
    const parts = wanted.split(/\s+/).filter(Boolean);
    const isNew = new Set(added.map(({ id }) => id));
    return every.filter(
      (asset) =>
        (isServer && !isNew.has(asset.id)) ||
        ((kind === "all" || kindOf(asset) === kind) &&
          (folder === null || asset.folder === folder) &&
          holds(asset, parts)),
    );
  }, [every, added, isServer, wanted, kind, folder]);
  const shown = only
    ? // Also what has been uploaded since, and by its id what nobody has told us about.
      [...only, ...chosen.filter((id) => !only.includes(id))].map(
        (id): MediaAsset => find(id) ?? { id, name: id, src: "" },
      )
    : matching;

  const place = JSON.stringify([query, kind, folder, only !== null]);
  const [drawn, setDrawn] = useState({ place, limit: STEP });
  if (drawn.place !== place) setDrawn({ place, limit: STEP });

  const max = multiple ? ownMax : undefined;
  const isFull = max !== undefined && chosen.length >= max;

  /** Whether people have chosen since they last added files: an upload doesn't take the place of that. */
  const hasChosen = useRef(false);
  const accept = ownAccept ?? acceptOf(ownKinds);
  const uploading = useUploads(onUpload, { accept, maxSize }, (asset, name) => {
    arrived.current.set(asset.id, asset);
    setAdded((all) => [asset, ...all.filter(({ id }) => id !== asset.id)]);
    announce(words.uploaded(name));
    if (!takesUploads) return;
    change((last) => {
      if (last.includes(asset.id)) return last;
      if (!multiple) return hasChosen.current ? last : [asset.id];
      return max !== undefined && last.length >= max ? last : [...last, asset.id];
    });
  });

  const present = ownKinds ?? (isServer ? [] : [...new Set(every.map(kindOf))]);
  const askFor = (next: string) => {
    const trimmed = next.trim();
    setTyped((last) => ({ ...last, asked: trimmed }));
    setOnly(null);
    setQuery(trimmed);
  };

  return {
    words,
    locale,
    region,
    announce,
    layout,
    size,
    details,
    multiple,
    max,
    isFull,
    isServer,
    accept,
    maxSize: maxSize === undefined ? "" : formatBytes(maxSize, { locale }),
    canUpload: onUpload !== undefined,
    uploading,
    upload(files: readonly File[], others?: readonly File[]) {
      hasChosen.current = false;
      uploading.add(files, others);
    },
    retry(id: string) {
      hasChosen.current = false;
      uploading.retry(id);
    },
    loading,
    error,
    onRetry,
    renderPicture,
    renderDetails,
    hasMore,
    onLoadMore,
    total,
    folders: folders && folders.length > 0 ? folders : undefined,
    kinds: ORDER.filter((each) => present.includes(each)),
    text: typed.text,
    /** With each letter. A server is only asked after a pause, and that goes through `askFor`. */
    type(text: string) {
      setTyped((last) => ({ ...last, text }));
      if (!isServer) askFor(text);
    },
    askFor,
    kind,
    setKind(next: MediaKind | "all") {
      setOnly(null);
      setKind(next);
    },
    folder,
    setFolder(next: string | null) {
      setOnly(null);
      setFolder(next);
    },
    isFiltered: query !== "" || kind !== "all" || folder !== null,
    showAll() {
      setTyped((last) => ({ ...last, text: "", asked: "" }));
      setOnly(null);
      setQuery("");
      setKind("all");
      setFolder(null);
    },
    isEmpty: every.length === 0,
    only: only !== null,
    setOnly: (on: boolean) => setOnly(on ? chosen : null),
    shown,
    /** Another one stands for other files. */
    place,
    limit: drawn.place === place ? drawn.limit : STEP,
    drawMore: () => setDrawn({ place, limit: drawn.limit + STEP }),
    chosen,
    /** What people ask for themselves. */
    change(make: (last: readonly string[]) => readonly string[]) {
      hasChosen.current = true;
      change(make);
    },
    find,
    filesOf,
    missing,
  };
}

type Library = ReturnType<typeof useLibrary>;

/* The files */

/** The picture of a file, or the icon of its kind when it has none or it doesn't load. */
function Picture({ asset, className }: { asset: MediaAsset; className?: string | undefined }) {
  const { name, type, preview, src } = asset;
  const kind = kindOf(asset);
  const address = preview ?? (kind === "image" ? src : undefined);
  const { status, ...image } = useImageStatus(address);
  if (!address || status === "error") {
    return (
      <FileTypeIcon
        name={name}
        type={type}
        kind={kind === "file" ? undefined : kind}
        size="lg"
        className="max-h-3/4 max-w-3/4"
      />
    );
  }
  return (
    <img
      {...image}
      src={address}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      data-slot="media-picker-image"
      className={cn("size-full", className)}
    />
  );
}

const tileSizes = {
  grid: { sm: "text-xs", md: "text-[0.8125rem]", lg: "text-sm" },
  list: { sm: "min-h-10 text-[0.8125rem]", md: "min-h-12 text-sm", lg: "min-h-14 text-base" },
};
const pictureSizes = { sm: "size-8", md: "size-10", lg: "size-12" };
// At least two beside each other, however little room there is.
const gridSizes = {
  sm: "grid-cols-[repeat(auto-fill,minmax(min(49%-0.125rem,5.5rem),1fr))]",
  md: "grid-cols-[repeat(auto-fill,minmax(min(49%-0.125rem,7.5rem),1fr))]",
  lg: "grid-cols-[repeat(auto-fill,minmax(min(49%-0.125rem,10.5rem),1fr))]",
};
const listClasses = (layout: Layout, size: Size) =>
  layout === "grid" ? cn("grid gap-1", gridSizes[size]) : "flex flex-col gap-0.5";

interface TileProps {
  asset: MediaAsset;
  /** For the ear: the name, its kind and what the picture shows. */
  label: string;
  clock: string | undefined;
  facts: string;
  layout: Layout;
  size: Size;
  multiple: boolean;
  /** Which one of the chosen it is, from 1 on. 0 for one that isn't. */
  order: number;
  isOut: boolean;
  tabIndex: number;
  itemRef: RefCallback<HTMLElement>;
  renderPicture: LibraryProps["renderPicture"];
}

/** With many files only those are drawn again that an arrow key or a press has changed. */
const Tile = memo(function Tile({
  asset,
  label,
  clock,
  facts,
  layout,
  size,
  multiple,
  order,
  isOut,
  tabIndex,
  itemRef,
  renderPicture,
}: TileProps) {
  const isGrid = layout === "grid";
  const isChosen = order > 0;
  const own = renderPicture?.(asset, "tile");
  return (
    <div
      ref={itemRef}
      role="option"
      tabIndex={tabIndex}
      aria-selected={isChosen}
      aria-disabled={isOut || undefined}
      data-slot="media-picker-tile"
      data-id={asset.id}
      data-selected={isChosen ? "" : undefined}
      className={cn(
        "group/tile relative flex min-w-0 scroll-m-2 select-none rounded-lg border-2 border-transparent p-1.5",
        "cursor-(--glowyx-cursor-action,pointer) focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        "hover:bg-muted/60 data-selected:border-primary data-selected:bg-primary/8",
        "aria-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) aria-disabled:opacity-50 aria-disabled:hover:bg-transparent",
        "forced-colors:border-[Canvas] forced-colors:data-selected:border-[Highlight] forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
        isGrid ? "flex-col gap-1.5" : "items-center gap-3 pe-3",
        tileSizes[layout][size],
      )}
    >
      {/* The whole name in one piece. What is drawn below says the same in parts. */}
      <span data-slot="media-picker-label" className="sr-only">
        {label}
      </span>
      <span
        aria-hidden="true"
        data-slot="media-picker-picture"
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted",
          isGrid ? "aspect-square w-full" : pictureSizes[size],
        )}
      >
        {own ?? <Picture asset={asset} className="object-cover" />}
        {isGrid && clock && (
          <span
            data-slot="media-picker-duration"
            className="absolute end-1 bottom-1 rounded-sm bg-background/85 px-1 text-foreground text-xs tabular-nums"
          >
            {clock}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        data-slot="media-picker-name"
        className={cn("flex min-w-0", isGrid ? "justify-center px-0.5" : "flex-1")}
      >
        {/* By itself: among Arabic the parts of "3-harbour.jpg" would change their places, and its
            beginning would be cut off in place of its end. */}
        <bdi data-slot="media-picker-name-text" className="truncate">
          {asset.name}
        </bdi>
      </span>
      {!isGrid && facts && (
        <span
          aria-hidden="true"
          data-slot="media-picker-facts"
          className="shrink-0 text-muted-foreground text-xs tabular-nums @max-lg:hidden"
        >
          <bdi>{facts}</bdi>
        </span>
      )}
      {(multiple || isChosen || !isGrid) && (
        <span
          aria-hidden="true"
          data-slot="media-picker-mark"
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-full border font-medium text-[0.6875rem] tabular-nums",
            isGrid && "absolute end-3 top-3",
            // It keeps its place in a row, so that the facts stand below each other.
            !multiple && !isChosen && "invisible",
            isChosen
              ? "border-primary bg-primary text-primary-foreground forced-color-adjust-none forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
              : "border-foreground/40 bg-background/80 opacity-70 group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100",
          )}
        >
          {isChosen &&
            (multiple ? order : <CheckIcon data-slot="media-picker-check" className="size-3.5" />)}
        </span>
      )}
    </div>
  );
});

/** How many are chosen, and once no more may be, what to do about it. */
const tally = (words: MediaPickerLabels, count: number, max: number | undefined) =>
  count === max ? words.full(count) : words.chosen(count, max);

interface TilesProps {
  library: Library;
  /** Uses what is chosen at once, in the window. */
  onUse: ((ids: readonly string[]) => void) | undefined;
  onActiveChange: (id: string) => void;
}

function Tiles({ library, onUse, onActiveChange }: TilesProps) {
  const { words, locale, layout, size, multiple, isFull, max, chosen, change, announce } = library;
  const drawn = library.only ? library.shown : library.shown.slice(0, library.limit);
  const { rootProps, itemProps } = useRovingFocus({
    columns: "auto",
    loop: false,
    typeahead: true,
    skipDisabled: false,
    defaultActive: chosen[0] ?? null,
    onActiveChange,
  });
  /** Where a run of files begins, for a press with Shift. */
  const anchor = useRef<string | null>(null);
  const orders = new Map(chosen.map((id, index) => [id, index + 1]));

  const idAt = ({ target }: { target: EventTarget }) =>
    (target as Element).closest<HTMLElement>("[data-slot=media-picker-tile]")?.dataset.id;

  const press = (id: string, isRun: boolean) => {
    if (!multiple) {
      change((last) => (last[0] === id ? last : [id]));
      return;
    }
    const from = isRun ? drawn.findIndex((asset) => asset.id === anchor.current) : -1;
    const to = drawn.findIndex((asset) => asset.id === id);
    if (from < 0) anchor.current = id;
    const run =
      from < 0
        ? [id]
        : drawn.slice(Math.min(from, to), Math.max(from, to) + 1).map((asset) => asset.id);
    const isGoing = from < 0 && orders.has(id);
    const news = run.filter((each) => !orders.has(each));
    if (!isGoing && max !== undefined && chosen.length + news.length > max) {
      announce(tally(words, Math.max(chosen.length, max), max));
    }
    change((last) => {
      if (isGoing) return last.filter((each) => each !== id);
      // More than `max` may have been chosen before: then there is no room, and all of them stay.
      const room = Math.max(0, (max ?? Number.POSITIVE_INFINITY) - last.length);
      const more = news.filter((each) => !last.includes(each)).slice(0, room);
      return more.length === 0 ? last : [...last, ...more];
    });
  };

  return (
    <div
      {...rootProps}
      role="listbox"
      aria-label={words.list}
      aria-multiselectable={multiple || undefined}
      aria-busy={library.loading || undefined}
      data-slot="media-picker-tiles"
      className={cn(listClasses(layout, size), "p-1")}
      onClick={(event: MouseEvent) => {
        const id = idAt(event);
        // The second press of two is the one that uses it.
        if (id !== undefined && (multiple || event.detail < 2)) press(id, event.shiftKey);
      }}
      onDoubleClick={(event: MouseEvent) => {
        const id = idAt(event);
        if (id !== undefined && !multiple) onUse?.([id]);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
        rootProps.onKeyDown(event);
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        const id = idAt(event);
        if (id === undefined || (event.key !== " " && event.key !== "Enter")) return;
        event.preventDefault();
        // A key that is held down would choose and take away in turn.
        if (event.repeat) return;
        if (event.key === "Enter" && !multiple && onUse) onUse([id]);
        else press(id, event.shiftKey);
      }}
    >
      {drawn.map((asset) => {
        const kind = kindOf(asset);
        const { id, name, alt, width, height, duration, bytes } = asset;
        const order = orders.get(id) ?? 0;
        const { ref, tabIndex } = itemProps(id, { selected: !multiple && order > 0 });
        const isTimed = duration !== undefined;
        return (
          <Tile
            key={id}
            itemRef={ref}
            tabIndex={tabIndex}
            asset={asset}
            label={[name, words.oneOf(kind), alt, isTimed && spokenTime(duration, locale)]
              .filter(Boolean)
              .join(", ")}
            clock={isTimed ? formatClock(duration) : undefined}
            facts={[
              isTimed ? formatClock(duration) : width && height && `${width} × ${height}`,
              formatBytes(bytes, { locale }),
            ]
              .filter(Boolean)
              .join(" · ")}
            layout={layout}
            size={size}
            multiple={multiple}
            order={order}
            isOut={isFull && order === 0}
            renderPicture={library.renderPicture}
          />
        );
      })}
    </div>
  );
}

function Waiting({ library: { words, layout, size } }: { library: Library }) {
  return (
    <div data-slot="media-picker-loading" className={cn(listClasses(layout, size), "p-1")}>
      <span role="status" data-slot="media-picker-status" className="sr-only">
        {words.loading}
      </span>
      {Array.from({ length: 12 }, (_, index) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: they are all the same
          key={index}
          data-slot="media-picker-loading-tile"
          className={cn("p-2", layout === "list" && "flex items-center gap-3")}
        >
          <Skeleton
            className={
              layout === "grid" ? "aspect-square w-full" : cn("shrink-0", pictureSizes[size])
            }
          />
          <Skeleton className={cn("h-3", layout === "grid" ? "mx-auto mt-2.5 w-3/4" : "w-1/2")} />
        </div>
      ))}
    </div>
  );
}

/** What stands there without any file to show: an error, nothing yet, or nothing found. */
function Nothing({ library, onChoose }: { library: Library; onChoose: () => void }) {
  const { words, error, onRetry, canUpload } = library;
  const isFailed = Boolean(error);
  const isNew = !isFailed && library.isEmpty && !library.isFiltered && !library.only;
  const Icon = isFailed ? ImageOffIcon : isNew ? ImagesIcon : SearchXIcon;
  const hint = isFailed
    ? error !== true && error
    : isNew
      ? canUpload && words.emptyHint
      : words.noneHint;
  return (
    <EmptyState live size="sm" className="min-h-full justify-center">
      <EmptyStateMedia>
        <Icon />
      </EmptyStateMedia>
      <EmptyStateTitle>
        {isFailed ? words.failed : isNew ? words.empty : words.none}
      </EmptyStateTitle>
      {hint && <EmptyStateDescription>{hint}</EmptyStateDescription>}
      <EmptyStateActions>
        {isFailed && onRetry && <Going onPress={onRetry}>{words.retry}</Going>}
        {isNew && canUpload && <Going onPress={onChoose}>{words.upload}</Going>}
        {!isFailed && !isNew && <Going onPress={library.showAll}>{words.showAll}</Going>}
      </EmptyStateActions>
    </EmptyState>
  );
}

/** A button that goes with what it does. The focus goes on to what is beside it. */
function Going({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  useIsomorphicLayoutEffect(() => {
    const element = box.current;
    return () => {
      if (element) handFocusOn(element);
    };
  }, []);
  return (
    <span ref={box} data-slot="media-picker-action" className="contents">
      <Button variant="outline" size="sm" onClick={onPress}>
        {children}
      </Button>
    </span>
  );
}

function UploadRow({ upload, library }: { upload: Upload; library: Library }) {
  const { words, locale, uploading } = library;
  const { id, file, state, progress, error } = upload;
  const box = useRef<HTMLLIElement>(null);
  useIsomorphicLayoutEffect(() => {
    const element = box.current;
    // It goes by itself once the file is there, whoever is on its button.
    return () => {
      if (element) handFocusOn(element);
    };
  }, []);
  return (
    <li ref={box}>
      <FileItem
        name={file.name}
        type={file.type}
        bytes={file.size}
        size="sm"
        state={state}
        progress={progress}
        error={error}
        detail={state === "ready" ? words.waiting : undefined}
        locale={locale}
        labels={{ ...(state !== "error" && { remove: words.cancelUpload }), ...words.item }}
        onRemove={() => uploading.cancel(id)}
        onRetry={() => library.retry(id)}
      />
    </li>
  );
}

/** The facts of one file, at the side, or below the files where there is no room beside them. */
function Details({
  library,
  id,
  asset,
  isOpen,
}: {
  library: Library;
  id: string;
  asset: MediaAsset | undefined;
  isOpen: boolean;
}) {
  const { words, locale, renderPicture, renderDetails } = library;
  const kind = asset && kindOf(asset);
  const facts: [string, ReactNode][] = asset
    ? [
        [words.dimensions, asset.width && asset.height && `${asset.width} × ${asset.height}`],
        [words.duration, asset.duration !== undefined && formatClock(asset.duration)],
        [words.bytes, formatBytes(asset.bytes, { locale })],
        [words.alt, asset.alt],
      ]
    : [];
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for the fields of a form
    <div
      id={id}
      role="group"
      aria-label={words.details}
      data-slot="media-picker-details"
      className={cn(
        "@max-4xl:col-span-full @4xl:flex min-w-0 @4xl:flex-col gap-3 overflow-y-auto overscroll-contain border-border text-sm @4xl:border-s @max-4xl:border-t @4xl:ps-4 @max-4xl:pt-3",
        isOpen ? "flex" : "hidden",
      )}
    >
      {asset && kind ? (
        <>
          <div
            data-slot="media-picker-preview"
            className="relative flex aspect-4/3 @4xl:w-full w-28 shrink-0 items-center justify-center self-start overflow-hidden rounded-md bg-muted"
          >
            {renderPicture?.(asset, "details") ?? (
              <Preview key={asset.id} asset={asset} kind={kind} />
            )}
          </div>
          <div
            data-slot="media-picker-about"
            className="flex min-w-0 flex-1 flex-col gap-2 @4xl:flex-none"
          >
            <div>
              <div data-slot="media-picker-details-name" className="wrap-anywhere font-medium">
                <bdi>{asset.name}</bdi>
              </div>
              <div data-slot="media-picker-details-kind" className="text-muted-foreground text-xs">
                {words.oneOf(kind)}
              </div>
            </div>
            <dl data-slot="media-picker-details-list" className="flex flex-col gap-1.5 text-xs">
              {facts.map(
                ([name, fact]) =>
                  fact && (
                    <div key={name}>
                      <dt data-slot="media-picker-details-term" className="text-muted-foreground">
                        {name}
                      </dt>
                      <dd data-slot="media-picker-details-fact" className="wrap-anywhere">
                        <bdi>{fact}</bdi>
                      </dd>
                    </div>
                  ),
              )}
            </dl>
            {renderDetails?.(asset)}
          </div>
        </>
      ) : (
        <p data-slot="media-picker-details-hint" className="text-muted-foreground">
          {words.detailsHint}
        </p>
      )}
    </div>
  );
}

/** The whole picture, or the browser's player for what has to be heard or seen to be chosen. */
function Preview({ asset, kind }: { asset: MediaAsset; kind: MediaKind }) {
  if (kind === "video") {
    return (
      // biome-ignore lint/a11y/useMediaCaption: the library doesn't say whether there are captions
      <video
        controls
        preload="none"
        src={asset.src || undefined}
        poster={asset.preview}
        aria-label={asset.name}
        data-slot="media-picker-player"
        className="size-full object-contain"
      />
    );
  }
  if (kind === "audio") {
    return (
      <span
        data-slot="media-picker-audio"
        className="flex size-full flex-col items-center justify-end gap-2 p-2"
      >
        <span data-slot="media-picker-cover" className="flex min-h-0 flex-1 items-center">
          <Picture asset={asset} className="object-contain" />
        </span>
        {/* biome-ignore lint/a11y/useMediaCaption: the library doesn't say whether there are captions */}
        <audio
          controls
          preload="none"
          src={asset.src || undefined}
          aria-label={asset.name}
          data-slot="media-picker-player"
          className="h-9 w-full shrink-0"
        />
      </span>
    );
  }
  return <Picture asset={asset} className="object-contain" />;
}

/* The parts put together */

/** How many are chosen, and what can be done with them. */
function Bar({ library, className }: { library: Library; className?: string | undefined }) {
  const { words, chosen, max, missing, change } = library;
  const count = chosen.length;
  return (
    <div
      data-slot="media-picker-bar"
      className={cn("flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm", className)}
    >
      <span data-slot="media-picker-count" className="me-1 text-muted-foreground tabular-nums">
        {tally(words, count, max)}
      </span>
      {library.multiple && (
        <Toggle
          size="sm"
          pressed={library.only}
          disabled={count === 0 && !library.only}
          onPressedChange={library.setOnly}
          className="max-w-full"
        >
          {words.onlyChosen}
        </Toggle>
      )}
      <Button
        variant="ghost"
        size="sm"
        // The focus stays on it, though there is nothing left to clear.
        focusableWhenDisabled
        disabled={count === 0}
        onClick={() => {
          library.setOnly(false);
          change(() => nobody);
        }}
      >
        {words.clear}
      </Button>
      {missing.length > 0 && (
        <span
          data-slot="media-picker-missing"
          className="flex basis-full flex-wrap items-center gap-2"
        >
          <InlineMessage tone="warning">{words.missing(missing.length)}</InlineMessage>
          <Going onPress={() => change((last) => last.filter((id) => !missing.includes(id)))}>
            {words.dropMissing(missing.length)}
          </Going>
        </span>
      )}
    </div>
  );
}

interface ViewProps {
  library: Library;
  search?: Ref<HTMLInputElement> | undefined;
  onUse?: ((ids: readonly string[]) => void) | undefined;
}

/** The search, the filters, the files and the details, for the window and for a page alike. */
function View({ library, search, onUse }: ViewProps) {
  const { words, size, folders, kinds, uploading, shown, isServer } = library;
  const input = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const detailsId = useId();
  const [active, setActive] = useState<string | null>(null);
  const [isOpen, setOpen] = useState(false);
  const asset = shown.find(({ id }) => id === active) ?? library.find(library.chosen.at(-1) ?? "");
  const { uploads, refused } = uploading;
  const named = refused.length > NAMED ? NAMED - 1 : refused.length;
  const hasFailed = Boolean(library.error) && shown.length > 0;
  const reasons = refused
    .slice(0, named)
    .map(({ name, problem }) => words.refused(name, problem, library.maxSize));
  if (refused.length > named) reasons.push(words.moreRefused(refused.length - named));
  const isWaiting = library.loading && shown.length === 0;
  const isCut = !library.only && shown.length > library.limit;
  const choose = () => input.current?.click();
  const { place } = library;
  const lastPlace = useRef(place);
  // What another search or folder shows is new, and is read from its beginning.
  useIsomorphicLayoutEffect(() => {
    if (lastPlace.current === place) return;
    lastPlace.current = place;
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [place]);
  // It opens where the chosen file is, and not always at the top.
  useIsomorphicLayoutEffect(() => {
    const box = scroller.current;
    const tile = box?.querySelector<HTMLElement>("[data-slot=media-picker-tile][data-selected]");
    if (box && tile) box.scrollTop = tile.offsetTop - (box.clientHeight - tile.offsetHeight) / 2;
  }, []);
  const folderItems = folders && [
    { value: "", label: words.allFolders, count: undefined },
    ...folders.map(({ id, name, count }) => ({ value: id, label: name, count })),
  ];

  return (
    <>
      <div data-slot="media-picker-toolbar" className="flex flex-wrap items-center gap-2">
        <SearchField
          ref={search}
          size={size}
          aria-label={words.search}
          placeholder={words.search}
          clearLabel={words.clearSearch}
          value={library.text}
          onValueChange={library.type}
          delay={isServer ? PAUSE : 0}
          onSearch={isServer ? library.askFor : undefined}
          loading={library.loading && !isWaiting}
          loadingLabel={words.loading}
          // It would send a form around the library.
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
          resultText={
            library.isFiltered && !library.loading
              ? words.found((isServer ? library.total : undefined) ?? shown.length)
              : ""
          }
          className="min-w-[min(100%,12rem)] flex-1"
        />
        {folderItems && (
          <div
            data-slot="media-picker-folder-choice"
            className="@2xl:hidden min-w-0 max-w-full flex-1 basis-32"
          >
            <Select
              items={folderItems}
              value={library.folder ?? ""}
              onValueChange={(next) => library.setFolder(next || null)}
            >
              <SelectTrigger size={size} aria-label={words.folders} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {folderItems.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {kinds.length > 1 && (
          <SegmentedControl
            size={size}
            aria-label={words.kinds}
            value={library.kind}
            onValueChange={library.setKind}
          >
            {(["all", ...kinds] as const).map((each) => (
              <SegmentedControlItem key={each} value={each}>
                {words.kind(each)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
        {library.canUpload && (
          <>
            <Button variant="outline" size={size} onClick={choose} className="max-w-full">
              <UploadIcon aria-hidden="true" />
              {words.upload}
            </Button>
            <input
              ref={input}
              type="file"
              hidden
              multiple
              accept={library.accept}
              onChange={({ currentTarget }) => {
                library.upload(Array.from(currentTarget.files ?? []));
                // The same file once more is a change too.
                currentTarget.value = "";
              }}
            />
          </>
        )}
        {library.details && (
          <IconButton
            label={words.details}
            size={size}
            aria-expanded={isOpen}
            aria-controls={detailsId}
            onClick={() => setOpen(!isOpen)}
            className="@4xl:hidden aria-expanded:bg-muted"
          >
            <InfoIcon />
          </IconButton>
        )}
      </div>

      <div
        data-slot="media-picker-body"
        className={cn(
          // Where the details don't fit beside the files they get a row below them, of at most half the
          // room. It is as high whatever is in it: a press shows another file, which would move the files.
          "grid min-h-0 flex-1 auto-rows-[minmax(0,13rem)] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(50%,1fr)] gap-x-4 gap-y-3",
          folders && "@2xl:grid-cols-[11rem_minmax(0,1fr)]",
          library.details &&
            (folders
              ? "@4xl:grid-cols-[11rem_minmax(0,1fr)_15rem]"
              : "@4xl:grid-cols-[minmax(0,1fr)_15rem]"),
        )}
      >
        {folderItems && (
          <Listbox
            variant="plain"
            mark="fill"
            size={size}
            maxHeight="none"
            selectOnFocus
            aria-label={words.folders}
            value={library.folder ?? ""}
            onValueChange={(next) => library.setFolder((next as string) || null)}
            className="@2xl:flex hidden min-h-0 overflow-y-auto"
          >
            {folderItems.map(({ value, label, count }) => (
              <ListboxItem key={value} value={value} label={label} icon={<FolderIcon />}>
                <span data-slot="media-picker-folder" className="flex gap-2">
                  <span data-slot="media-picker-folder-name" className="flex min-w-0 flex-1">
                    <bdi data-slot="media-picker-folder-text" className="truncate">
                      {label}
                    </bdi>
                  </span>
                  {count !== undefined && (
                    <span
                      data-slot="media-picker-folder-count"
                      className="text-muted-foreground tabular-nums"
                    >
                      {count}
                    </span>
                  )}
                </span>
              </ListboxItem>
            ))}
          </Listbox>
        )}

        <div data-slot="media-picker-main" className="flex min-h-0 min-w-0 flex-col">
          {/* At most half of the room, however much there is to say: the rest is for the files. */}
          <div
            data-slot="media-picker-news"
            className={cn(
              "flex max-h-[min(12rem,50%)] shrink-0 flex-col gap-2 overflow-y-auto overscroll-contain",
              (reasons.length > 0 || uploads.length > 0 || hasFailed) && "pb-2",
            )}
          >
            <InlineMessage tone="error" live="polite" className="empty:hidden">
              {reasons.length > 0 &&
                reasons.map((reason, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: two may have the same name, and they only change together
                  <span key={index} data-slot="media-picker-refused" className="block">
                    {reason}
                  </span>
                ))}
            </InlineMessage>
            {uploads.length > 0 && (
              <ul
                aria-label={words.uploads}
                data-slot="media-picker-uploads"
                className="flex flex-col gap-1"
              >
                {uploads.map((upload) => (
                  <UploadRow key={upload.id} upload={upload} library={library} />
                ))}
              </ul>
            )}
            {hasFailed && (
              <span data-slot="media-picker-error" className="flex flex-wrap items-center gap-2">
                <InlineMessage tone="error" live="polite">
                  {library.error === true ? words.failed : library.error}
                </InlineMessage>
                {library.onRetry && <Going onPress={library.onRetry}>{words.retry}</Going>}
              </span>
            )}
          </div>
          <div
            ref={scroller}
            data-slot="media-picker-scroller"
            className={cn(
              "relative min-h-0 flex-1 overscroll-contain",
              // Nobody has to scroll through grey tiles.
              isWaiting ? "overflow-hidden" : "overflow-y-auto",
            )}
          >
            {isWaiting ? (
              <Waiting library={library} />
            ) : shown.length === 0 ? (
              <Nothing library={library} onChoose={choose} />
            ) : (
              <div
                data-slot="media-picker-files"
                className={cn(
                  "transition-opacity duration-150 motion-reduce:transition-none",
                  library.loading && "opacity-60",
                )}
              >
                <Tiles library={library} onUse={onUse} onActiveChange={setActive} />
                {!library.only && (
                  <LoadMore
                    auto
                    hasMore={isCut || library.hasMore}
                    onLoadMore={async (options) => {
                      if (isCut) library.drawMore();
                      else await library.onLoadMore?.(options);
                    }}
                    loaded={Math.min(shown.length, library.limit)}
                    total={(isServer ? library.total : undefined) ?? shown.length}
                    resetKey={`${library.kind} ${library.folder} ${library.text}`}
                    labels={{ end: null, ...words.more }}
                    className="py-2"
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {library.details && (
          <Details library={library} id={detailsId} asset={asset} isOpen={isOpen} />
        )}
      </div>
    </>
  );
}

const frameClasses =
  "@container relative flex min-h-84 min-w-0 flex-1 flex-col gap-3 text-foreground";

/** The box around it all, which takes files that are dropped. */
const Frame = forwardRef<HTMLElement, PartProps<"div"> & { library: Library }>(function Frame(
  { library, children, className, ...props },
  forwardedRef,
) {
  const { words, accept, canUpload } = library;
  const root = useRef<HTMLElement>(null);
  const { over, fits } = useFileDrop(root, {
    accept,
    enabled: canUpload,
    onFiles: (files, { refused }) =>
      library.upload(
        files,
        // Those that fit are folders, which a picker can't take.
        refused.filter((file) => file.size > 0 || !acceptsFile(file, accept)),
      ),
  });
  return usePart(
    "div",
    "media-picker-browser",
    cn(frameClasses, className),
    {
      ...props,
      children: (
        <>
          {children}
          {over && (
            <div
              data-slot="media-picker-drop"
              className={cn(
                "pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg border-2 border-dashed bg-background/85 p-4 text-center font-medium",
                fits === false ? "border-destructive" : "border-primary",
              )}
            >
              {fits === false ? words.wrongType : words.release}
            </div>
          )}
          {library.region}
        </>
      ),
    },
    useMergedRefs(root, forwardedRef),
  );
});

/** Tells the owner, who gets a list only with `multiple`. */
function tell(
  { onValueChange, multiple }: LibraryProps,
  ids: readonly string[],
  files: MediaAsset[],
): void {
  const value = multiple ? [...ids] : (ids[0] ?? null);
  onValueChange?.(value as MediaPickerValue<boolean>, files);
}

/* On a page */

export type MediaPickerBrowserProps<Multiple extends boolean = false> = Omit<
  PartProps<"div">,
  keyof MediaPickerBrowserOwnProps<Multiple> | "children"
> &
  MediaPickerBrowserOwnProps<Multiple>;

/** What the library takes. All else is for the element. */
const libraryProps: Record<keyof LibraryProps, true> = {
  assets: true,
  value: true,
  defaultValue: true,
  onValueChange: true,
  multiple: true,
  max: true,
  known: true,
  kinds: true,
  folders: true,
  mode: true,
  query: true,
  onQueryChange: true,
  kind: true,
  onKindChange: true,
  folder: true,
  onFolderChange: true,
  loading: true,
  error: true,
  onRetry: true,
  hasMore: true,
  onLoadMore: true,
  total: true,
  onUpload: true,
  accept: true,
  maxSize: true,
  layout: true,
  size: true,
  details: true,
  renderPicture: true,
  renderDetails: true,
  locale: true,
  labels: true,
};

const Browser = forwardRef<HTMLElement, MediaPickerBrowserProps<boolean>>(
  function MediaPickerBrowser(props, forwardedRef) {
    const { key, ref } = useFormReset<HTMLElement>();
    const [value, setValue] = useResetValue<RawValue>(key, props.value, props.defaultValue ?? null);
    const ids = useIds(value);
    const library = useLibrary(props, ids, true, (next, files) => {
      setValue(next);
      tell(props, next, files);
    });
    const rest = Object.fromEntries(
      Object.entries(props).filter(([name]) => !(name in libraryProps)),
    ) as PartProps<"div">;
    return (
      <Frame
        {...rest}
        ref={useMergedRefs(ref, forwardedRef)}
        library={library}
        className={cn("h-144 max-h-[85dvh] w-full", rest.className)}
      >
        <View library={library} />
        <Bar library={library} className="border-border border-t pt-2" />
      </Frame>
    );
  },
);

/**
 * The library on a page of its own, or in a window of yours. What people press is chosen at once. Its
 * height is `36rem`, and `className` sets another.
 */
export const MediaPickerBrowser = Browser as unknown as <Multiple extends boolean = false>(
  props: MediaPickerBrowserProps<Multiple> & RefAttributes<HTMLElement>,
) => ReactElement;

/* In a window */

interface Picker {
  library: Library;
  /** What was chosen when it was last used. */
  value: readonly string[];
  field: FormValueField;
  trigger: RefObject<HTMLElement | null>;
  /** Takes over the ids. The window is still open then. */
  commit: (ids: readonly string[]) => void;
  /** Takes them over and closes it. */
  use: (ids: readonly string[]) => void;
}

const PickerContext = createContext<Picker | null>(null);

function usePicker(part: string): Picker {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} must stand inside a MediaPicker.`);
  return picker;
}

export interface MediaPickerOwnProps<Multiple extends boolean = false>
  extends MediaPickerBrowserOwnProps<Multiple> {
  /** A MediaPickerTrigger and a MediaPickerContent. */
  children?: ReactNode | undefined;
  /** Whether the window is open, when you keep that yourself. */
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: DialogProps["onOpenChange"] | undefined;
  /** The name in the form's data, which has one entry for each id. The name of a Field comes first. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Whether something has to be chosen. Default `false`. */
  required?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
}

export type MediaPickerProps<Multiple extends boolean = false> = MediaPickerOwnProps<Multiple>;

/**
 * Chooses files from a library in a window. Nothing changes until people use what they have chosen:
 * closing the window in any other way leaves the value as it was.
 */
export function MediaPicker<Multiple extends boolean = false>(props: MediaPickerProps<Multiple>) {
  const {
    children,
    open,
    defaultOpen = false,
    onOpenChange,
    name,
    form,
    required,
    disabled,
  } = props;
  const options = props as unknown as LibraryProps;
  const { key, ref } = useFormReset<HTMLInputElement>();
  const [value, setValue] = useResetValue<RawValue>(
    key,
    options.value,
    options.defaultValue ?? null,
  );
  const ids = useIds(value);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = open ?? ownOpen;
  const trigger = useRef<HTMLElement>(null);
  const actions: DialogProps["actionsRef"] = useRef(null);

  const [draft, setDraft] = useState(ids);
  const library = useLibrary(options, draft, isOpen, setDraft);
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    // Each time it starts from what is in use, whatever was left behind the last time.
    if (isOpen) {
      setDraft(ids);
      library.setOnly(false);
      library.uploading.forgetRefused();
    }
  }

  const commit = (next: readonly string[]) => {
    const isSame = next.length === ids.length && next.every((id, index) => id === ids[index]);
    if (isSame) return;
    setValue(next);
    tell(options, next, library.filesOf(next));
  };

  return (
    <FormValue
      value={ids}
      name={name}
      form={form}
      required={required}
      disabled={disabled}
      focusRef={trigger}
    >
      {(field) => (
        <PickerContext.Provider
          value={{
            library,
            value: ids,
            field,
            trigger,
            commit,
            use(next) {
              commit(next);
              actions.current?.close();
            },
          }}
        >
          <Dialog
            open={isOpen}
            actionsRef={actions}
            onOpenChange={(next, details) => {
              onOpenChange?.(next, details);
              if (!details.isCanceled) setOwnOpen(next);
            }}
          >
            {children}
          </Dialog>
          {/* Knows the form, for its reset. */}
          <input ref={ref} type="hidden" form={form} />
        </PickerContext.Provider>
      )}
    </FormValue>
  );
}

export type MediaPickerTriggerProps = DialogTriggerProps;

/** Opens the window. It is an outlined Button, or what you pass as `render`. */
export const MediaPickerTrigger = forwardRef<HTMLButtonElement, MediaPickerTriggerProps>(
  function MediaPickerTrigger({ children, render, onFocus, onBlur, disabled, ...props }, ref) {
    const { field, library, trigger } = usePicker("MediaPickerTrigger");
    const ownId = useId();
    const id = props.id ?? ownId;
    const labelledBy = field["aria-labelledby"];
    return (
      <DialogTrigger
        // Its Field's label and its own words are the name together.
        aria-labelledby={labelledBy && !props["aria-label"] ? `${labelledBy} ${id}` : undefined}
        aria-describedby={field["aria-describedby"]}
        {...props}
        id={id}
        ref={useMergedRefs(ref, trigger as Ref<HTMLButtonElement>)}
        data-slot="media-picker-trigger"
        data-invalid={field.invalid ? "" : undefined}
        disabled={disabled ?? field.disabled}
        render={
          render ?? (
            <Button
              variant="outline"
              className="data-invalid:border-destructive data-invalid:ring-(length:--glowyx-ring-width,3px) data-invalid:ring-destructive/25"
            />
          )
        }
        onFocus={(event) => {
          onFocus?.(event);
          (field.onFocus as FocusEventHandler<HTMLElement>)(event);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          (field.onBlur as FocusEventHandler<HTMLElement>)(event);
        }}
      >
        {children ?? library.words.trigger}
      </DialogTrigger>
    );
  },
);

export interface MediaPickerContentOwnProps {
  /** Default `labels.title`. */
  title?: ReactNode | undefined;
  /** A line below the title. */
  description?: ReactNode | undefined;
}

export type MediaPickerContentProps = MediaPickerContentOwnProps &
  Omit<DialogContentProps, "title" | "children" | "scroll">;

const windowPadding = "px-(--glowyx-overlay-pad,--spacing(6)) max-sm:px-4";

/** The window with the library, and the buttons that use or leave what is chosen. */
export const MediaPickerContent = forwardRef<HTMLDivElement, MediaPickerContentProps>(
  function MediaPickerContent({ title, description, className, ...props }, ref) {
    const { library, value, commit, use } = usePicker("MediaPickerContent");
    const { words, chosen } = library;
    const search = useRef<HTMLInputElement>(null);
    const popup = useRef<HTMLDivElement>(null);
    return (
      <DialogContent
        ref={useMergedRefs(popup, ref)}
        size="xl"
        // A finger would get the keyboard at once, over half of the files.
        initialFocus={(way) => (way === "touch" ? popup : search).current ?? true}
        {...props}
        scroll="body"
        className={mergeClassName("h-[min(46rem,100cqh)]", className)}
      >
        <DialogHeader>
          <DialogTitle>{title ?? words.title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {/* A Field around the button would take the search for its own control. */}
        <BaseField.Root render={contentsOnly}>
          <Frame library={library} className={windowPadding}>
            <View library={library} search={search} onUse={use} />
          </Frame>
          <DialogFooter className="flex-row flex-wrap items-center">
            <Bar library={library} className="flex-1 max-sm:basis-full" />
            <DialogClose render={<Button variant="outline" />} className="max-sm:flex-1">
              {words.cancel}
            </DialogClose>
            <DialogClose
              render={<Button />}
              disabled={chosen.length === 0 && value.length === 0}
              onClick={() => commit(chosen)}
              className="max-w-full max-sm:flex-1"
            >
              {words.use(chosen.length)}
            </DialogClose>
          </DialogFooter>
        </BaseField.Root>
      </DialogContent>
    );
  },
);
