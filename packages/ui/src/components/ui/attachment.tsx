"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { CircleAlertIcon, RotateCwIcon, XIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type UseImageStatusReturn, useImageStatus } from "../../hooks/use-image-status.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useObjectUrl } from "../../hooks/use-object-url.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type FileKind, fileKind } from "../../lib/file-kind.js";
import { formatBytes } from "../../lib/file-size.js";
import { safeUrl } from "../../lib/safe-url.js";
import { CircularProgress } from "./circular-progress.js";
import { FileTypeIcon } from "./file-type-icon.js";
import { IconButton, type IconButtonProps } from "./icon-button.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { ScrollFade } from "./scroll-fade.js";
import { Truncate } from "./truncate.js";

type Variant = "tile" | "row" | "chip";
type Size = "sm" | "md" | "lg";

export interface AttachmentListOwnProps {
  /** The name of the list, for screen readers. Default `"Attachments"`. */
  label?: string | undefined;
  /**
   * `"wrap"` goes on in the next line. `"scroll"` keeps to one row that scrolls sideways, for a prompt.
   * Default `"wrap"`.
   */
  layout?: "wrap" | "scroll" | undefined;
  /**
   * Called when the last file was removed with the keyboard, and nothing in the list is left to take
   * the focus. Put it into the text field.
   */
  onEmptyFocus?: (() => void) | undefined;
}

export type AttachmentListProps = AttachmentListOwnProps & PartProps<"ul">;

interface ListState {
  list: RefObject<HTMLElement | null>;
  onEmptyFocus: (() => void) | undefined;
}
const ListContext = createContext<ListState | null>(null);

/** The files of a prompt or a message, each an Attachment. Without any it draws nothing. */
export const AttachmentList = forwardRef<HTMLElement, AttachmentListProps>(function AttachmentList(
  { label = "Attachments", layout = "wrap", onEmptyFocus, children, render, ...props },
  ref,
) {
  const list = useRef<HTMLElement>(null);
  const count = Children.toArray(children).length;
  const scrolls = layout === "scroll";

  const before = useRef(count);
  useEffect(() => {
    const row = list.current;
    // A new file stands at the end, where nobody would see that it has come.
    if (row && scrolls && count > before.current) {
      const fromRight = getComputedStyle(row).direction === "rtl";
      row.scrollTo?.({ left: fromRight ? -row.scrollWidth : row.scrollWidth });
    }
    before.current = count;
  }, [count, scrolls]);

  const state = useMemo(
    () => ({ list: list as RefObject<HTMLElement | null>, onEmptyFocus }),
    [onEmptyFocus],
  );
  const element = usePart(
    "ul",
    "attachment-list",
    cn(
      "m-0 flex min-w-0 list-none items-start gap-3 p-0",
      scrolls
        ? // The room keeps the crosses and the focus rings from being cut off.
          "-ms-1.5 -mt-3.5 -mb-1.5 w-[calc(100%+0.375rem)] ps-1.5 pe-3.5 pt-3.5 pb-1.5 [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin] motion-safe:scroll-smooth [&>*]:shrink-0"
        : "max-w-full flex-wrap in-data-[from=user]:justify-end",
    ),
    {
      ...props,
      children,
      render: scrolls ? (
        <ScrollFade axis="x" size={5} render={(render as ReactElement | undefined) ?? <ul />} />
      ) : (
        render
      ),
    },
    useMergedRefs<HTMLElement>(list, ref),
    // Safari takes a list without marks for no list.
    { role: "list", "aria-label": label, "data-layout": layout },
  );
  return count > 0 ? <ListContext.Provider value={state}>{element}</ListContext.Provider> : null;
});

export interface AttachmentLabels {
  /** The file's kind, read after its name, and shown when its size isn't known. Default "PDF". */
  kind: (kind: FileKind) => string;
  /** In place of the size while it is uploaded. `null` when nobody knows how far it is. Default "Uploading, 42%". */
  uploading: (percent: string | null) => string;
  /** In place of the size while your server reads it. Default "Reading". */
  processing: string;
  /** The name of the ring that shows how far it is. Default "Uploading report.pdf". */
  progress: (name: string, status: "uploading" | "processing") => string;
  /** Said when it is there. Default "report.pdf is ready". */
  ready: (name: string) => string;
  /** Stands there when it failed and no `error` says why. Default "Upload failed". */
  failed: string;
  /** Said when it failed. Default "report.pdf: Upload failed". */
  failure: (name: string, error: string) => string;
  /** The name of the button to try again. Default "Try report.pdf again". */
  retry: (name: string) => string;
  /** The name of the button to remove it. Default "Remove report.pdf". */
  remove: (name: string) => string;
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

const englishLabels: AttachmentLabels = {
  kind: (kind) => kinds[kind],
  uploading: (percent) => (percent ? `Uploading, ${percent}` : "Uploading"),
  processing: "Reading",
  progress: (name, status) => `${status === "uploading" ? "Uploading" : "Reading"} ${name}`,
  ready: (name) => `${name} is ready`,
  failed: "Upload failed",
  failure: (name, error) => `${name}: ${error}`,
  retry: (name) => `Try ${name} again`,
  remove: (name) => `Remove ${name}`,
};

export interface AttachmentOwnProps {
  /** Its name with its ending. A long one is cut in its middle, so that the ending stays. Default: that of `file`. */
  name?: string | undefined;
  /** Its MIME type, such as `"image/png"`. It counts more than the name's ending. Default: that of `file`. */
  type?: string | undefined;
  /** Its size in bytes. 0 is an empty file: leave it out when it isn't known. Default: that of `file`. */
  bytes?: number | undefined;
  /** What somebody has just chosen. A picture is shown, as far as the browser can draw it. */
  file?: Blob | undefined;
  /** The address of a small picture of it. It counts more than `file`. */
  src?: string | undefined;
  /** Where it opens. An address that isn't safe to follow, `blob:` among them, opens nothing. */
  href?: string | undefined;
  /**
   * Opens it in place of `href`: your router's link, or `<button type="button" onClick={…} />` for a
   * preview.
   */
  nameRender?: ReactElement | undefined;
  /**
   * A square with the picture or the icon, a row with the name and the size, or one line for a message
   * that was sent. Default `"tile"`.
   */
  variant?: Variant | undefined;
  /** Tiles of 48, 64 and 80px, rows of 40, 48 and 56px, chips of 28, 32 and 40px. Default `"md"`. */
  size?: Size | undefined;
  /** `"processing"` is a file that has arrived and is still being read. Default `"ready"`. */
  status?: "uploading" | "processing" | "ready" | "error" | undefined;
  /** How much of it has arrived, from 0 to 100. Leave it out, or pass `null`, when nobody knows. */
  progress?: number | null | undefined;
  /** Why it failed, with `status="error"`. */
  error?: string | undefined;
  /** Adds a button to try again, with `status="error"`. It works for as long as a returned promise does. */
  onRetry?: (() => unknown) | undefined;
  /** Adds a button to remove it. Taking it out of the list is up to you. */
  onRemove?: (() => unknown) | undefined;
  /** How the size and the progress are written. Default: the reader's own language. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words it writes itself, for a page in another language. */
  labels?: Partial<AttachmentLabels> | undefined;
}

export type AttachmentProps = AttachmentOwnProps & Omit<PartProps<"li">, "name" | "type">;

interface AttachmentState extends Pick<AttachmentOwnProps, "type" | "onRetry" | "onRemove"> {
  variant: Variant;
  size: Size;
  status: NonNullable<AttachmentOwnProps["status"]>;
  name: string;
  labels: AttachmentLabels;
  /** Its kind and size in words, for a screen reader. */
  facts: string;
  /** What stands below the name. */
  note: string;
  /** How far it is, or `null`. */
  progress: number | null;
  percent: string | null;
  /** Whether the picture or the icon is all there is to see of it, so that it has the name. */
  alone: boolean;
  /** The picture, unless there is none or the browser can't draw it. */
  image: (Omit<UseImageStatusReturn, "status"> & { src: string }) | null;
  /** Puts the link round what names the file. */
  opening: (name: ReactNode, className?: string) => ReactNode;
}

const AttachmentContext = createContext<AttachmentState | null>(null);

function useAttachment(part: string): AttachmentState {
  const state = useContext(AttachmentContext);
  if (!state) throw new Error(`Glowyx UI: ${part} must be used inside an Attachment.`);
  return state;
}

const boxes: Record<Variant, Record<Size, string>> = {
  tile: {
    sm: "size-(--glowyx-attachment-tile-size,--spacing(12))",
    md: "size-(--glowyx-attachment-tile-size,--spacing(16))",
    lg: "size-(--glowyx-attachment-tile-size,--spacing(20))",
  },
  row: {
    sm: "min-h-10 w-56 gap-2.5 px-2 py-0.5",
    md: "min-h-12 w-64 gap-3 px-2.5 py-1",
    lg: "min-h-14 w-72 gap-3 px-3 py-1",
  },
  chip: {
    sm: "min-h-7 gap-1 py-1 ps-1 pe-2",
    md: "min-h-8 gap-1.5 py-1 ps-1.5 pe-2.5",
    lg: "min-h-10 gap-2 py-1 ps-2 pe-3",
  },
};
/** A tile that failed grows, so that the reason has room beside the picture. */
const failedTiles = {
  sm: "min-h-12 max-w-[min(16rem,100%)] gap-2 pe-2",
  md: "min-h-16 max-w-[min(18rem,100%)] gap-2.5 pe-2.5",
  lg: "min-h-20 max-w-[min(20rem,100%)] gap-3 pe-3",
};

/** A file in a prompt or a message. In an AttachmentList it is an item of that list. */
export const Attachment = forwardRef<HTMLElement, AttachmentProps>(function Attachment(
  {
    name: ownName,
    type: ownType,
    bytes: ownBytes,
    file,
    src,
    href,
    nameRender,
    variant = "tile",
    size = "md",
    status = "ready",
    progress: ownProgress,
    error,
    onRetry,
    onRemove,
    locale: ownLocale,
    labels: ownLabels,
    render,
    className,
    children,
    ...props
  },
  ref,
) {
  const inList = useContext(ListContext) !== null;
  const root = useRef<HTMLElement>(null);
  const labels = { ...englishLabels, ...ownLabels };
  const locale = useFormatLocale(ownLocale);
  const failed = status === "error";

  const given = ownName ?? (file as File | undefined)?.name;
  const type = ownType ?? file?.type;
  const bytes = ownBytes ?? file?.size;
  const kind = fileKind(given, type);
  const kindName = labels.kind(kind);
  const name = given || kindName;

  // Whether a browser can draw it, only the browser knows: Safari draws a HEIC. In an img no script runs.
  const url = useObjectUrl(src ?? (kind === "image" ? file : undefined));
  const { status: drawn, ...image } = useImageStatus(url);

  const now =
    status === "uploading" && Number.isFinite(ownProgress)
      ? Math.min(100, Math.max(0, ownProgress as number))
      : null;
  /** The furthest it has been: a ring that runs backwards looks like a fault. */
  const [far, setFar] = useState({ name, at: now });
  const progress =
    now === null || far.at === null || far.name !== name ? now : Math.max(now, far.at);
  if (far.name !== name || far.at !== progress) setFar({ name, at: progress });
  const percent =
    progress === null
      ? null
      : new Intl.NumberFormat(locale, { style: "percent" }).format(Math.floor(progress) / 100);

  const reason = error || labels.failed;
  const { announce, region } = useAnnounce();
  const before = useRef(status);
  useEffect(() => {
    if (before.current === status) return;
    before.current = status;
    // An empty one takes back what waits, such as when it is tried again at once.
    announce(failed ? labels.failure(name, reason) : status === "ready" ? labels.ready(name) : "");
  });
  // Not in every file of a long conversation, but from before there is something to say.
  const [speaks, setSpeaks] = useState(status !== "ready");
  if (!speaks && status !== "ready") setSpeaks(true);

  // After Try again the focus stays on the file. On Remove, a second press on Enter would throw it away.
  useFocusHandover(root as RefObject<HTMLElement | null>, status, () => {
    if (root.current) root.current.tabIndex = -1;
    return root.current;
  });

  const tile = variant === "tile";
  const drawable = url !== undefined && drawn !== "error";
  const safe = safeUrl(href);
  const opens = safe !== null || (nameRender !== undefined && !href);
  const state: AttachmentState = {
    name,
    type,
    variant,
    size,
    status,
    labels,
    onRetry,
    onRemove,
    progress,
    percent,
    facts: [given && kindName, formatBytes(bytes, { locale, style: "long" })]
      .filter(Boolean)
      .join(", "),
    note: failed
      ? reason
      : status === "processing"
        ? labels.processing
        : status === "uploading"
          ? // One line has no room for more than the figure.
            (variant === "chip" && percent) || labels.uploading(percent)
          : formatBytes(bytes, { locale }) || kindName,
    // The smallest tile has no room for letters.
    alone: tile && !failed && (drawable || size === "sm"),
    image: drawable ? { ...image, src: url } : null,
    opening: (words, className) =>
      opens ? (
        <LinkOverlay
          href={safe?.href}
          render={nameRender}
          className={cn("block min-w-0 max-w-full text-start", className)}
        >
          {words}
        </LinkOverlay>
      ) : (
        words
      ),
  };

  return (
    <AttachmentContext.Provider value={state}>
      <LinkArea
        ref={useMergedRefs<HTMLElement>(root, ref as ForwardedRef<HTMLElement>)}
        render={(render as ReactElement | undefined) ?? (inList ? <li /> : undefined)}
        lift={opens}
        data-slot="attachment"
        data-variant={variant}
        data-size={size}
        data-status={status}
        title={tile ? name : undefined}
        className={cn(
          "group/attachment flex min-w-0 max-w-full items-center border border-border bg-card text-start text-card-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2",
          variant === "chip"
            ? "rounded-(--glowyx-attachment-radius,--theme(--radius-md))"
            : "rounded-(--glowyx-attachment-radius,--theme(--radius-lg))",
          tile && failed ? failedTiles[size] : boxes[variant][size],
          tile && "shrink-0",
          tile && !failed && "flex-col justify-center gap-0.5",
          failed && "border-destructive forced-colors:border-dashed",
          className,
        )}
        {...(props as PartProps<"div">)}
      >
        {children ?? (
          <>
            <AttachmentMedia />
            <AttachmentInfo />
            {onRemove && <AttachmentRemove />}
          </>
        )}
        {speaks && region}
      </LinkArea>
    </AttachmentContext.Provider>
  );
});

const pictures: Record<Variant, Record<Size, string>> = {
  tile: { sm: "size-8", md: "size-8", lg: "size-10" },
  row: { sm: "size-7", md: "size-8", lg: "size-10" },
  chip: { sm: "size-5", md: "size-5", lg: "size-5" },
};
const failedPictures = { sm: "w-12", md: "w-16", lg: "w-20" };
/** On a picture. Round an icon it is as wide as that. */
const rings: Record<Variant, Record<Size, string>> = {
  tile: { sm: "w-6", md: "w-8", lg: "w-10" },
  row: { sm: "w-5", md: "w-6", lg: "w-7" },
  chip: { sm: "w-4", md: "w-4", lg: "w-4" },
};

export type AttachmentMediaProps = PartProps<"span">;

/**
 * The picture of the file, or the icon of its kind, under a ring while it is uploaded. `children` take
 * the place of both. In a tile without a name they name the file themselves.
 */
export const AttachmentMedia = forwardRef<HTMLElement, AttachmentMediaProps>(
  function AttachmentMedia({ children, ...props }, ref) {
    const state = useAttachment("AttachmentMedia");
    const { name, type, variant, size, status, progress, image, alone, labels } = state;
    const chip = variant === "chip";
    const failed = status === "error";
    const wide = failed && variant === "tile";
    const disc = image !== null || failed;
    const label = alone ? name : undefined;
    const media =
      children ??
      (image ? (
        <img
          {...image}
          alt={label ?? ""}
          data-slot="attachment-picture"
          decoding="async"
          draggable={false}
          className="size-full object-cover"
        />
      ) : (
        <FileTypeIcon
          name={name}
          type={type}
          label={label}
          size={chip ? "sm" : "md"}
          // It stands below a tile, and would show in pieces round what lies over it.
          showExtension={status === "ready" && (alone || variant === "row")}
          className={pictures[variant][size]}
        />
      ));
    return usePart(
      "span",
      "attachment-media",
      cn(
        "flex shrink-0 items-center justify-center",
        alone ? "absolute inset-0 rounded-[inherit]" : "relative",
        wide
          ? [
              "self-stretch rounded-s-[calc(var(--glowyx-attachment-radius,var(--radius))-1px)] bg-muted",
              failedPictures[size],
            ]
          : !alone && pictures[variant][size],
        image && ["overflow-hidden bg-muted", !alone && !wide && "rounded-sm"],
      ),
      {
        ...props,
        children: (
          <>
            {alone ? state.opening(media, "flex size-full items-center justify-center") : media}
            {status !== "ready" && (
              <span
                data-slot="attachment-veil"
                className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[inherit] bg-card/60"
              >
                <span
                  data-slot="attachment-status"
                  className={cn(
                    "flex items-center justify-center rounded-full text-destructive",
                    // On a picture of any colour it is still seen.
                    disc ? "bg-card p-0.5" : pictures[variant][size],
                    chip ? "[&>svg]:size-4" : "[&>svg]:size-5",
                  )}
                >
                  {status === "error" ? (
                    <CircleAlertIcon aria-hidden="true" data-slot="attachment-alert" />
                  ) : (
                    <CircularProgress
                      value={progress}
                      size={chip ? "xs" : "sm"}
                      thickness="thin"
                      aria-label={labels.progress(name, status)}
                      getAriaValueText={() => state.percent ?? state.note}
                      className={disc ? rings[variant][size] : "w-full"}
                    />
                  )}
                </span>
              </span>
            )}
          </>
        ),
      },
      ref,
    );
  },
);

/** Runs a handler, and says whether what it promised is still on its way. */
function usePress(handler: (() => unknown) | undefined) {
  const [loading, setLoading] = useState(false);
  const press = () => {
    const answer = handler?.();
    if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return;
    setLoading(true);
    void Promise.resolve(answer).finally(() => setLoading(false));
  };
  return { loading, press };
}

const text = {
  sm: { name: "text-[0.8125rem]/4.5", note: "text-xs/4" },
  md: { name: "text-sm/5", note: "text-xs/4" },
  lg: { name: "text-base/6", note: "text-sm/5" },
};

export type AttachmentInfoProps = PartProps<"span">;

/**
 * The name, and below it the size, how far it is, or why it failed with the button to try again.
 * `children` take the place of the size: `12 pages`.
 */
export const AttachmentInfo = forwardRef<HTMLElement, AttachmentInfoProps>(function AttachmentInfo(
  { children, ...props },
  ref,
) {
  const state = useAttachment("AttachmentInfo");
  const { name, variant, size, status, alone, labels, onRetry } = state;
  const { loading, press } = usePress(onRetry);
  const failed = status === "error";
  const chip = variant === "chip";
  const square = variant === "tile" && !failed;
  const facts = state.facts && `, ${state.facts}`;
  const own = children != null && status === "ready";

  const lines = (
    <>
      <span
        data-slot="attachment-text"
        className={cn(
          "flex min-w-0 flex-1",
          chip ? "items-center gap-x-1.5" : "flex-col",
          // Nothing of the reason is cut off: it goes on below the name.
          chip && failed && "flex-wrap",
          square && "text-center",
        )}
      >
        <span
          data-slot="attachment-name"
          className={cn(
            "min-w-0",
            square
              ? size === "lg"
                ? "text-[0.6875rem]/3.5"
                : "text-[0.625rem]/3"
              : ["font-medium", text[size].name],
            chip && "max-w-48",
          )}
        >
          {state.opening(
            <Truncate
              at="middle"
              keepEnd="extension"
              // A tile has the whole name in its title.
              tooltip={variant !== "tile"}
              className="max-w-full align-top"
            >
              {name}
            </Truncate>,
            square ? "text-center" : undefined,
          )}
          <span data-slot="attachment-facts" className="sr-only" suppressHydrationWarning>
            {facts}
          </span>
        </span>
        {!square && (
          <span
            data-slot="attachment-note"
            // The facts and the ring say it to screen readers.
            aria-hidden={failed || own ? undefined : true}
            className={cn(
              "wrap-anywhere tabular-nums",
              text[size].note,
              failed
                ? "text-destructive forced-colors:font-semibold"
                : ["text-muted-foreground", chip && "shrink-0"],
            )}
          >
            {own ? children : <bdi suppressHydrationWarning>{state.note}</bdi>}
          </span>
        )}
      </span>
      {failed && onRetry && (
        <IconButton
          size={chip ? "xs" : "sm"}
          label={labels.retry(name)}
          loading={loading}
          onClick={press}
          data-slot="attachment-retry"
          className="print:hidden"
        >
          <RotateCwIcon />
        </IconButton>
      )}
    </>
  );
  return usePart(
    "span",
    "attachment-info",
    alone
      ? "sr-only"
      : cn(
          "flex min-w-0 items-center gap-1",
          square ? "w-full px-1" : !chip && "flex-1",
          // The picture beside it reaches both edges, so the tile itself has no room above and below.
          variant === "tile" && failed && "py-1",
        ),
    { ...props, children: alone ? facts : lines },
    ref,
    { suppressHydrationWarning: true },
  );
});

export interface AttachmentRemoveOwnProps {
  /** Takes the file out of your list. Default: the `onRemove` of the Attachment. */
  onRemove?: (() => unknown) | undefined;
  /** The name of the button. Default `"Remove report.pdf"`. */
  label?: string | undefined;
}

export type AttachmentRemoveProps = AttachmentRemoveOwnProps &
  Omit<IconButtonProps, keyof AttachmentRemoveOwnProps>;

const removers = "[data-slot=attachment-remove]:not(:disabled)";

/** The button that removes the file. The focus then goes to the one of the next file. */
export const AttachmentRemove = forwardRef<HTMLElement, AttachmentRemoveProps>(
  function AttachmentRemove({ onRemove, label, className, children, ...props }, ref) {
    const state = useAttachment("AttachmentRemove");
    const list = useContext(ListContext);
    const { loading, press } = usePress(onRemove ?? state.onRemove);
    const button = useRef<HTMLElement>(null);
    /** Set by a press with the keyboard: gives the focus on once the file has gone. */
    const handOn = useRef<(() => void) | null>(null);
    const tile = state.variant === "tile";

    useIsomorphicLayoutEffect(
      () => () => {
        // The page may move the focus itself, and the list may go together with its last file.
        queueMicrotask(() => handOn.current?.());
      },
      [],
    );

    const remove = useStableCallback(() => {
      const { current: own } = button;
      const all = [...(list?.list.current?.querySelectorAll<HTMLElement>(removers) ?? [])];
      const at = own ? all.indexOf(own) : -1;
      const others = [...all.slice(at + 1), ...all.slice(0, Math.max(at, 0)).reverse()];
      handOn.current = own?.matches(":focus")
        ? () => {
            const { activeElement, body } = own.ownerDocument;
            if (activeElement && activeElement !== body) return;
            const next = others.find(({ isConnected }) => isConnected);
            if (next) next.focus();
            else list?.onEmptyFocus?.();
          }
        : null;
      press();
    });

    return (
      <IconButton
        ref={useMergedRefs<HTMLElement>(button, ref)}
        size="xs"
        variant={tile ? "outline" : "ghost"}
        label={label ?? state.labels.remove(state.name)}
        loading={loading}
        data-slot="attachment-remove"
        className={cn(
          "print:hidden",
          tile
            ? "absolute -end-2 -top-2 bg-background shadow-xs transition-opacity duration-150 group-hover/attachment:opacity-100 focus-visible:opacity-100 aria-busy:opacity-100 motion-reduce:transition-none"
            : "-me-1.5",
          // Without a pointer that can hover, it is always there.
          tile && state.status !== "error" && "[@media(hover:hover)]:opacity-0",
          className,
        )}
        {...mergeProps<"button">(
          {
            // Under a pointer the focus stays where it was, such as in the text field.
            onMouseDown: (event) => event.preventDefault(),
            onClick: remove,
          },
          props as object,
        )}
      >
        {children ?? <XIcon />}
      </IconButton>
    );
  },
);
