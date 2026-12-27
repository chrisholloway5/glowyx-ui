"use client";

import { cn } from "cn";
import { DownloadIcon } from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useObjectUrl } from "../../hooks/use-object-url.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { downloadFile } from "../../lib/download-file.js";
import { type FileKind, fileKind } from "../../lib/file-kind.js";
import { formatBytes } from "../../lib/file-size.js";
import { runsScript } from "../../lib/script-address.js";
import { AudioPlayer } from "./audio-player.js";
import { Button } from "./button.js";
import { FileTypeIcon } from "./file-type-icon.js";
import { IconButton } from "./icon-button.js";
import { Image } from "./image.js";
import { ScrollBox } from "./scroll-box.js";
import { Spinner } from "./spinner.js";
import { Truncate } from "./truncate.js";
import { VideoPlayer } from "./video-player.js";

/** A file that lies on a server. */
export interface FilePreviewAddress {
  /** Its name with the ending, which tells the kind when there is no `type`. */
  name: string;
  /** Where it is. Without one the address is still on its way, and the preview keeps its place for it. */
  url?: string | null | undefined;
  /** Its MIME type. It counts more than the name's ending. */
  type?: string | undefined;
  /** Its size in bytes. Leave it out when it isn't known: 0 is an empty file. */
  size?: number | undefined;
}

/** What a renderer of your own gets, the same for a File and for an address. */
export interface FilePreviewRendererFile {
  name: string;
  type: string | undefined;
  size: number | undefined;
  kind: FileKind;
  /** Where to read it: your address, or one made for the File that goes when the preview does. */
  url: string;
}

/** The words it writes itself. */
export interface FilePreviewLabels {
  /** The file's kind, before its size. Default `"PDF"`, for one. */
  kind: (kind: FileKind) => string;
  /** The names of the download buttons. Default `"Download report.pdf"`. */
  download: (name: string) => string;
  /** What is written on the large one. Default `"Download"`. */
  downloadShort: string;
  /** Said while a file is on its way. Default `"Loading the preview"`. */
  loading: string;
  /** Below a text of which only the start is shown. Default `"Only the first 100 kB are shown."`. */
  cut: (shown: string) => string;
  /** Default `"This file is empty."`. */
  empty: string;
  /** For a kind that a browser can't show. Default `"There is no preview for this kind of file."`. */
  unknown: string;
  /** For a file that couldn't be loaded or read. Default `"This file can't be shown here."`. */
  failed: string;
}

const kinds: Record<FileKind, string> = {
  document: "Document",
  sheet: "Spreadsheet",
  slides: "Presentation",
  pdf: "PDF",
  image: "Picture",
  video: "Video",
  audio: "Audio",
  archive: "Archive",
  code: "Code",
  data: "Data",
  font: "Font",
  model: "3D model",
  text: "Text",
  folder: "Folder",
  other: "File",
};

const englishLabels: FilePreviewLabels = {
  kind: (kind) => kinds[kind],
  download: (name) => `Download ${name}`,
  downloadShort: "Download",
  loading: "Loading the preview",
  cut: (shown) => `Only the first ${shown} are shown.`,
  empty: "This file is empty.",
  unknown: "There is no preview for this kind of file.",
  failed: "This file can't be shown here.",
};

export interface FilePreviewOwnProps {
  /** A File from an input or a drop, or the name and the address of one on your server. */
  file: File | FilePreviewAddress;
  /**
   * How high a picture, a PDF and a text are: a number of pixels or a CSS size. A film is no higher, and
   * a sound and a file without a preview are as high as they need. Default `"24rem"`.
   */
  height?: number | string | undefined;
  /** The bar with the name, the kind, the size and the download. Default `"shown"`. */
  head?: "shown" | "none" | undefined;
  /** Your own buttons in the bar, before the download. */
  actions?: ReactNode | undefined;
  /** Whether the file can be saved from here. Default `true`. */
  download?: boolean | undefined;
  /** How many bytes of a text are read and shown at most. Default `100_000`. */
  textLimit?: number | undefined;
  /**
   * Your own previews, by the kind of file: for one that has none, such as `sheet`, or in place of ours.
   * Each gets the file with an address to read it from.
   */
  renderers?: Partial<Record<FileKind, (file: FilePreviewRendererFile) => ReactNode>> | undefined;
  /** What stands there when there is nothing to show. Default the file's icon, a sentence and a download. */
  fallback?: ReactNode | undefined;
  /** Whose numbers the size is written in. Default: the reader's own language. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for a page in another language. */
  labels?: Partial<FilePreviewLabels> | undefined;
}

export type FilePreviewProps = FilePreviewOwnProps &
  Omit<PartProps<"div">, "children" | keyof FilePreviewOwnProps>;

type Viewer = "image" | "video" | "audio" | "pdf" | "text" | "other";

/** What shows a kind. HTML and SVG that come as text are code: they are read, never run. */
function viewerOf(kind: FileKind, name: string, type: string | undefined): Viewer {
  switch (kind) {
    case "image":
    case "video":
    case "audio":
    case "pdf":
    case "text":
      return kind;
    case "code":
    case "data":
      return "text";
    case "sheet":
      // Of the sheets these two are plain text.
      return /\.[ct]sv$/i.test(name) || /csv|tab-separated/.test(type ?? "") ? "text" : "other";
    default:
      return "other";
  }
}

/** The start of a text, or that it is none. */
type Start = { text: string; cut: boolean } | "failed" | "binary";

/** At most `limit` bytes of it. What comes after them isn't asked for. */
async function readStart(source: Blob | string, limit: number, signal: AbortSignal) {
  const parts: Uint8Array[] = [];
  let length = 0;
  if (typeof source === "string") {
    const response = await fetch(source, { signal });
    if (!response.ok) throw new Error(String(response.status));
    const reader = response.body?.getReader();
    while (reader && length <= limit) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      length += value.length;
    }
    if (length > limit) reader?.cancel().catch(() => {});
  } else {
    parts.push(new Uint8Array(await source.slice(0, limit + 1).arrayBuffer()));
    length = parts[0]?.length ?? 0;
  }
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.length;
  }
  const cut = length > limit;
  // `stream` leaves out a character of which only the first bytes are there.
  const text = new TextDecoder().decode(bytes.subarray(0, limit), { stream: cut });
  return { text, cut };
}

/** The start of the text at `source`, or nothing while it is on its way. */
function useStart(source: Blob | string | null, limit: number): Start | undefined {
  const [answer, setAnswer] = useState<{ source: unknown; limit: number; start: Start }>();
  useEffect(() => {
    if (source === null) return;
    const end = new AbortController();
    const say = (start: Start) => {
      if (!end.signal.aborted) setAnswer({ source, limit, start });
    };
    readStart(source, limit, end.signal).then(
      // No text has this character, and nearly every other file does.
      (start) => say(start.text.includes("\0") ? "binary" : start),
      () => say("failed"),
    );
    return () => end.abort();
  }, [source, limit]);
  // An answer about an earlier file is none.
  return answer?.source === source && answer.limit === limit ? answer.start : undefined;
}

const subscribeNothing = () => () => {};

/** Whether the browser says that it can't show a PDF in a page, as on Android. */
const usePdfRefused = () =>
  useSyncExternalStore(
    subscribeNothing,
    () => (navigator as { pdfViewerEnabled?: boolean }).pdfViewerEnabled === false,
    () => false,
  );

const tall = "h-(--glowyx-file-preview-height)";

/**
 * A page that calls itself report.pdf would run in the viewer's place, as a page of yours. With this
 * type the browser takes it for a PDF or for nothing.
 */
const asPdf = (blob: Blob) => blob.slice(0, blob.size, "application/pdf");

function useSafe(blob: File | undefined, isPdf: boolean): Blob | undefined {
  return useMemo(() => (blob && isPdf ? asPdf(blob) : blob), [blob, isPdf]);
}

/** What to show for a PDF's address. One of another site stays as it is: a page there can't reach yours. */
async function readPdf(address: string, signal: AbortSignal): Promise<Blob | string> {
  if (new URL(address, document.baseURI).origin !== window.location.origin) return address;
  const response = await fetch(address, { signal });
  if (!response.ok) throw new Error(String(response.status));
  return asPdf(await response.blob());
}

/** The PDF at `address`, nothing while it is on its way, and `null` when it doesn't come. */
function usePdf(address: string | undefined): Blob | string | null | undefined {
  const [answer, setAnswer] = useState<{ address: string; pdf: Blob | string | null }>();
  useEffect(() => {
    if (address === undefined) return;
    const end = new AbortController();
    const say = (pdf: Blob | string | null) => {
      if (!end.signal.aborted) setAnswer({ address, pdf });
    };
    readPdf(address, end.signal).then(say, () => say(null));
    return () => end.abort();
  }, [address]);
  return answer?.address === address ? answer?.pdf : undefined;
}

/** Shows what is in a file: a picture, a film, a sound, a PDF or a text. Anything else can be saved. */
export const FilePreview = forwardRef<HTMLDivElement, FilePreviewProps>(function FilePreview(
  {
    file,
    height = "24rem",
    head = "shown",
    actions,
    download = true,
    textLimit = 100_000,
    renderers,
    fallback,
    locale: ownLocale,
    labels: ownLabels,
    style,
    ...props
  },
  ref,
) {
  const labels = { ...englishLabels, ...ownLabels };
  const locale = useFormatLocale(ownLocale);
  const { name, size } = file;
  const type = file.type || undefined;
  const blob = "slice" in file ? file : undefined;
  const given = "slice" in file || runsScript(file.url) ? undefined : (file.url ?? undefined);
  const kind = fileKind(name, type);
  const viewer = viewerOf(kind, name, type);
  const renderer = renderers?.[kind];
  const isRead = viewer === "text" && !renderer;
  const isEmpty = size === 0;

  const isPdf = viewer === "pdf" && !renderer && !isEmpty;
  const pdfRefused = usePdfRefused() && isPdf;
  const pdf = usePdf(isPdf && !pdfRefused ? given : undefined);
  const safe = useSafe(blob, viewer === "pdf");
  const isShown = !isEmpty && !isRead && (viewer !== "other" || renderer !== undefined);
  const url = useObjectUrl(isShown ? (blob ? safe : isPdf ? pdf : given) : undefined);

  const source = isRead && !isEmpty ? (blob ?? given ?? null) : null;
  const start = useStart(source, Math.max(1, textLimit));
  const [broken, setBroken] = useState<string>();

  const isUnknown = (viewer === "other" && !renderer) || start === "binary";
  const isFailed =
    start === "failed" ||
    pdfRefused ||
    pdf === null ||
    (url !== undefined && broken === url && !renderer);
  const isLoading =
    !isEmpty && !isUnknown && !isFailed && (isRead ? start === undefined : url === undefined);
  const text = typeof start === "object" ? start : undefined;
  const wasEmpty = text?.text === "";

  const { announce, region } = useAnnounce();
  const cut = text?.cut ? labels.cut(formatBytes(textLimit, { locale })) : "";
  const said = isLoading
    ? labels.loading
    : isFailed
      ? labels.failed
      : wasEmpty
        ? labels.empty
        : cut;
  useEffect(() => announce(said), [said, announce]);

  const downloadName = labels.download(name);
  const link = (
    // Another site's file can't be saved by an address alone: it opens, and then not over this page.
    // biome-ignore lint/a11y/useAnchorContent: what is written on it comes with the button it is drawn as.
    <a href={given} download={name} target="_blank" rel="noopener noreferrer" />
  );
  // Not a link for a File: opened in a tab of its own, a page in it would run as one of yours.
  const save = blob && (() => downloadFile(blob, name));
  const canSave = download && (blob !== undefined || given !== undefined);
  const words = (
    <>
      <DownloadIcon aria-hidden="true" />
      {labels.downloadShort}
    </>
  );

  /** What stands there in place of the file. */
  const instead = (sentence: string) => (
    <div
      data-slot="file-preview-instead"
      className={cn(
        "flex w-full flex-col items-center justify-center gap-3 px-6 py-8 text-center",
        // What was to be shown has its place already.
        !isUnknown && !isEmpty && "min-h-(--glowyx-file-preview-height)",
      )}
    >
      {!isEmpty && !wasEmpty && fallback !== undefined ? (
        fallback
      ) : (
        <>
          <FileTypeIcon name={name} type={type} size="lg" className="size-16" />
          <div data-slot="file-preview-words" className="flex max-w-full flex-col gap-1">
            {head === "none" && (
              <span
                data-slot="file-preview-name"
                className="wrap-anywhere font-medium text-foreground text-sm"
              >
                <bdi>{name}</bdi>
              </span>
            )}
            <p data-slot="file-preview-sentence" className="text-pretty text-sm">
              {sentence}
            </p>
          </div>
          {canSave &&
            (save ? (
              <Button variant="outline" size="sm" aria-label={downloadName} onClick={save}>
                {words}
              </Button>
            ) : (
              <a
                {...link.props}
                href={given}
                aria-label={downloadName}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {words}
              </a>
            ))}
        </>
      )}
    </div>
  );

  let content: ReactNode;
  if (isEmpty || wasEmpty) content = instead(labels.empty);
  else if (isUnknown) content = instead(labels.unknown);
  else if (isFailed) content = instead(labels.failed);
  else if (text) {
    content = (
      <>
        <ScrollBox
          axis="both"
          label={name}
          restoreKey={name}
          // Code is written from the left on every page.
          dir={kind === "text" ? "auto" : "ltr"}
          render={<pre />}
          data-slot="file-preview-text"
          className={cn(
            tall,
            "w-full bg-card p-4 font-mono text-[0.8125rem] text-card-foreground leading-5 [tab-size:2]",
            kind === "text" ? "wrap-anywhere whitespace-pre-wrap" : "whitespace-pre",
          )}
        >
          {text.text}
        </ScrollBox>
        {cut && (
          <p
            data-slot="file-preview-note"
            className="w-full border-border border-t bg-card px-4 py-2 text-muted-foreground text-xs"
          >
            {cut}
          </p>
        )}
      </>
    );
  } else if (isLoading || url === undefined) {
    content = (
      <div
        data-slot="file-preview-waiting"
        className={cn(
          "flex w-full items-center justify-center",
          viewer === "audio" ? "h-24" : tall,
        )}
      >
        {/* Most files are there before anybody could see it. */}
        <span
          aria-hidden="true"
          data-slot="file-preview-spinner"
          className="transition-opacity delay-200 duration-150 starting:opacity-0 motion-reduce:transition-none"
        >
          <Spinner className="size-6" />
        </span>
      </div>
    );
  } else if (renderer) content = renderer({ name, type, size, kind, url });
  else if (viewer === "image") {
    // An SVG in an img runs no script and loads nothing.
    content = (
      <Image
        key={url}
        src={url}
        alt={name}
        shape="square"
        fit="contain"
        placeholder="none"
        className={tall}
        // Never larger than it is: an icon would be nothing but blur.
        imageClassName="object-scale-down"
        onStatusChange={(status) => status === "error" && setBroken(url)}
      />
    );
  } else if (viewer === "video") {
    content = (
      <VideoPlayer
        key={url}
        label={name}
        src={url}
        locale={locale}
        className="mx-auto max-w-[calc(var(--glowyx-file-preview-height)*16/9)] rounded-none border-0"
      />
    );
  } else if (viewer === "audio") {
    content = (
      <div data-slot="file-preview-sound" className="w-full p-4">
        <AudioPlayer
          key={url}
          layout="bubble"
          seek="bar"
          label={name}
          src={url}
          locale={locale}
          className="bg-card text-card-foreground"
        />
      </div>
    );
  } else {
    content = (
      <object
        key={url}
        data={url}
        type="application/pdf"
        aria-label={name}
        data-slot="file-preview-pdf"
        className={cn("block w-full", tall)}
      >
        {/* The browser shows this where it has no viewer. In a frame there would be nothing. */}
        {instead(labels.failed)}
      </object>
    );
  }

  const facts = (style: "short" | "long") => [
    labels.kind(kind),
    formatBytes(size, { locale, style }),
  ];

  return usePart(
    "div",
    "file-preview",
    "relative flex w-full min-w-0 flex-col overflow-clip rounded-(--glowyx-file-preview-radius,--theme(--radius-xl)) border border-border bg-card text-card-foreground",
    {
      ...props,
      style: {
        "--glowyx-file-preview-height": typeof height === "number" ? `${height}px` : height,
        ...style,
      } as CSSProperties,
      children: (
        <>
          {head === "shown" && (
            <div
              data-slot="file-preview-head"
              className="flex min-w-0 items-center gap-3 border-border border-b px-3 py-2"
            >
              <FileTypeIcon name={name} type={type} />
              <div data-slot="file-preview-title" className="min-w-0 flex-1">
                <div data-slot="file-preview-name" className="flex min-w-0 font-medium text-sm/5">
                  <Truncate at="middle" keepEnd="extension">
                    {name}
                  </Truncate>
                </div>
                <div
                  data-slot="file-preview-facts"
                  className="relative text-muted-foreground text-xs/4 tabular-nums"
                >
                  <span aria-hidden="true" suppressHydrationWarning>
                    {facts("short").filter(Boolean).join(" · ")}
                  </span>
                  <span
                    data-slot="file-preview-spoken"
                    className="sr-only"
                    suppressHydrationWarning
                  >
                    {facts("long").filter(Boolean).join(", ")}
                  </span>
                </div>
              </div>
              {(actions || canSave) && (
                <div data-slot="file-preview-actions" className="flex shrink-0 items-center gap-1">
                  {actions}
                  {canSave && (
                    <IconButton
                      size="sm"
                      label={downloadName}
                      onClick={save}
                      render={save ? undefined : link}
                    >
                      <DownloadIcon aria-hidden="true" />
                    </IconButton>
                  )}
                </div>
              )}
            </div>
          )}
          <div
            data-slot="file-preview-surface"
            className="flex w-full min-w-0 flex-col bg-muted text-muted-foreground"
          >
            {content}
          </div>
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      role: "group",
      "aria-label": name,
      "aria-busy": isLoading || undefined,
      "data-kind": kind,
      "data-state": isLoading ? "loading" : isFailed ? "error" : "ready",
    },
  );
});
