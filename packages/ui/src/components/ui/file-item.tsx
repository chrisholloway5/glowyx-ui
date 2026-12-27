"use client";

import { cn } from "cn";
import { CheckIcon, CircleAlertIcon, FileXIcon, RotateCwIcon, XIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactElement, type ReactNode, useRef } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useImageStatus } from "../../hooks/use-image-status.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type FileKind, fileKind } from "../../lib/file-kind.js";
import { formatBytes } from "../../lib/file-size.js";
import { FileTypeIcon } from "./file-type-icon.js";
import { IconButton } from "./icon-button.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { Progress } from "./progress.js";
import { Truncate } from "./truncate.js";

type Size = "sm" | "md" | "lg";

export interface FileThumbOwnProps {
  /** The file's name, whose ending tells the kind. */
  name?: string | undefined;
  /** The file's MIME type, such as a File's `type`. It counts more than the ending. */
  type?: string | undefined;
  /** The address of a picture of the file. Without one, or when it can't be loaded, it is the icon. */
  src?: string | undefined;
  /** 28, 32 or 40px, or `"full"`: as wide as its place, 4 to 3. Default `"md"`. */
  size?: Size | "full" | undefined;
  /** What it shows, for one without the file's name beside it. Without it, it is hidden from screen readers. */
  label?: string | undefined;
}

export type FileThumbProps = FileThumbOwnProps & Omit<PartProps<"span">, "children">;

const thumbSizes = { sm: "size-7", md: "size-8", lg: "size-10", full: "aspect-4/3 w-full" };

/** A small picture of a file, or the icon of its kind. */
export const FileThumb = forwardRef<HTMLSpanElement, FileThumbProps>(function FileThumb(
  { name, type, src, size = "md", label, ...props },
  ref,
) {
  const { status, ...image } = useImageStatus(src);
  const picture = Boolean(src) && status !== "error";
  return usePart(
    "span",
    "file-thumb",
    cn(
      "relative flex shrink-0 items-center justify-center",
      thumbSizes[size],
      picture && "overflow-hidden bg-muted",
      picture && size !== "full" && "rounded-sm",
    ),
    {
      ...props,
      children: picture ? (
        <img
          {...image}
          src={src}
          alt={label ?? ""}
          data-slot="file-thumb-picture"
          draggable={false}
          className="size-full object-cover"
        />
      ) : (
        <FileTypeIcon
          name={name}
          type={type}
          label={label}
          size={size === "full" ? "lg" : "md"}
          className={size === "full" ? undefined : "size-full"}
        />
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
});

export interface FileItemLabels {
  /** The file's kind, read after its name and shown when nothing else is known of it. */
  kind: (kind: FileKind) => string;
  /** Stands in place of the size while the file is on its way. `null` when nobody knows how far it is. */
  uploading: (percent: string | null) => string;
  /** The name of the progress bar. */
  progress: (name: string) => string;
  /** Read before the size with `state="done"`, and said when a file has arrived. */
  uploaded: string;
  /** Stands there with `state="error"` when there is no `error`. */
  failed: string;
  /** Stands there with `state="missing"`. */
  missing: string;
  /** Read after the name with `selected`. */
  selected: string;
  /** The names of the buttons. */
  retry: (name: string) => string;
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

const englishLabels: FileItemLabels = {
  kind: (kind) => kinds[kind],
  uploading: (percent) => (percent ? `Uploading, ${percent}` : "Uploading"),
  progress: (name) => `Uploading ${name}`,
  uploaded: "Uploaded",
  failed: "Upload failed",
  missing: "No longer available",
  selected: "Selected",
  retry: (name) => `Try ${name} again`,
  remove: (name) => `Remove ${name}`,
};

export interface FileItemOwnProps {
  /** The file's name with its ending. A long one is cut in its middle, so that the ending stays. */
  name: string;
  /** Its size in bytes. Leave it out when it isn't known: 0 is an empty file. */
  bytes?: number | undefined;
  /** Its MIME type, such as a File's `type`. Without it the name's ending tells the kind. */
  type?: string | undefined;
  /** What else there is to say, after the size: `"Changed yesterday"`. A chip has no room for it. */
  detail?: ReactNode | undefined;
  /** The address of a small picture of it. Without one it has the icon of its kind. */
  src?: string | undefined;
  /** Where the file is. The whole of the item opens it. */
  href?: string | undefined;
  /**
   * Opens the file in place of `href`: your router's link, or `<button type="button" onClick={…} />` for
   * a preview.
   */
  nameRender?: ReactElement | undefined;
  /** A row, a tile with the picture above the name, or a chip of one line. Default `"row"`. */
  layout?: "row" | "tile" | "chip" | undefined;
  /** With a line round it, or without, for a list that has lines of its own. Default `"outline"`. */
  variant?: "outline" | "plain" | undefined;
  /** Rows of 40, 48 and 56px, tiles of 128, 160 and 192px, chips of 28, 32 and 40px. Default `"md"`. */
  size?: Size | undefined;
  /** `done` is a file that has just arrived, `missing` one that is no longer there. Default `"ready"`. */
  state?: "ready" | "uploading" | "done" | "error" | "missing" | undefined;
  /** How much of it has arrived, from 0 to 100. Without it the bar only says that something happens. */
  progress?: number | null | undefined;
  /** Why it failed, with `state="error"`. A chip only reads it aloud: write it beside the chip too. */
  error?: string | undefined;
  /** Buttons of your own, before those to try again and to remove. */
  actions?: ReactNode | undefined;
  /** Adds a button to remove it. Taking it out of the list is up to you. */
  onRemove?: (() => void) | undefined;
  /** Adds a button to try again, with `state="error"`. */
  onRetry?: (() => void) | undefined;
  /** Marks it as chosen. Default `false`. */
  selected?: boolean | undefined;
  /** It can't be opened, tried again or removed now. Default `false`. */
  disabled?: boolean | undefined;
  /** How the size and the progress are written. Default: the reader's own language. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for a page in another language. */
  labels?: Partial<FileItemLabels> | undefined;
}

export type FileItemProps = FileItemOwnProps & Omit<PartProps<"div">, "children">;

const layouts = {
  row: {
    base: "flex items-center gap-3 rounded-(--glowyx-file-item-radius,--theme(--radius-lg))",
    sm: "min-h-(--glowyx-file-item-height,--spacing(10)) px-2 py-0.5",
    md: "min-h-(--glowyx-file-item-height,--spacing(12)) px-2.5 py-1",
    lg: "min-h-(--glowyx-file-item-height,--spacing(14)) px-3 py-1",
  },
  tile: {
    base: "flex max-w-full flex-col rounded-(--glowyx-file-item-radius,--theme(--radius-lg))",
    sm: "w-(--glowyx-file-item-tile-width,--spacing(32))",
    md: "w-(--glowyx-file-item-tile-width,--spacing(40))",
    lg: "w-(--glowyx-file-item-tile-width,--spacing(48))",
  },
  chip: {
    base: "inline-flex max-w-full items-center rounded-(--glowyx-file-item-radius,--theme(--radius-md)) align-middle",
    sm: "min-h-7 gap-1 ps-1 pe-2",
    md: "min-h-8 gap-1.5 ps-1.5 pe-2.5",
    lg: "min-h-10 gap-2 ps-2 pe-3",
  },
};

const text = {
  sm: { name: "text-[0.8125rem]/4.5", meta: "text-xs/4" },
  md: { name: "text-sm/5", meta: "text-xs/4" },
  lg: { name: "text-base/6", meta: "text-sm/5" },
};

const tilePadding = { sm: "p-2", md: "p-3", lg: "p-3.5" };
const buttonSizes = { sm: "xs", md: "sm", lg: "md" } as const;

const removeButton = "[data-slot=file-item-remove]:not(:disabled)";

/** The remove buttons of the items after this one and then of those before it, the nearest first. */
function neighbours(item: HTMLElement): HTMLElement[] {
  const list = item.closest("ul,ol,[role=list],[role=group]") ?? item.parentElement;
  const all = [...(list?.querySelectorAll<HTMLElement>(removeButton) ?? [])];
  const at = all.findIndex((button) => item.contains(button));
  return at < 0 ? [] : [...all.slice(at + 1), ...all.slice(0, at).reverse()];
}

/** Whether nothing has the focus, as after the element that had it has gone. */
function isFocusLost({ ownerDocument }: HTMLElement): boolean {
  const { activeElement, body } = ownerDocument;
  return !activeElement || activeElement === body;
}

/** A file with its kind, name, size and state. For a list, put each in an `li`, or pass `render={<li />}`. */
export const FileItem = forwardRef<HTMLDivElement, FileItemProps>(function FileItem(
  {
    name,
    bytes,
    type,
    detail,
    src,
    href,
    nameRender,
    layout = "row",
    variant = "outline",
    size = "md",
    state = "ready",
    progress: ownProgress,
    error,
    actions,
    onRemove,
    onRetry,
    selected = false,
    disabled = false,
    locale: ownLocale,
    labels: ownLabels,
    className,
    ...props
  },
  ref,
) {
  const labels = { ...englishLabels, ...ownLabels };
  const locale = useFormatLocale(ownLocale);
  const root = useRef<HTMLElement>(null);
  const chip = layout === "chip";
  const missing = state === "missing";
  const uploading = state === "uploading";

  const { announce, region } = useAnnounce();
  const before = useRef(state);
  /** Set by a press on Try again, which takes the button away. */
  const retried = useRef(false);
  /** Set by a press on Remove: where the focus goes when the item has gone. */
  const next = useRef<HTMLElement[] | null>(null);
  const failure = error || labels.failed;

  useIsomorphicLayoutEffect(() => {
    if (before.current === state) return;
    before.current = state;
    if (state === "done") announce(`${name}: ${labels.uploaded}`);
    if (state === "error") announce(`${name}: ${failure}`);
    const item = root.current;
    if (!retried.current || state === "error" || !item) return;
    retried.current = false;
    // Not to the button beside it: a second press on Enter would remove the file.
    if (!isFocusLost(item)) return;
    item.tabIndex = -1;
    item.focus({ preventScroll: true });
  });

  useIsomorphicLayoutEffect(
    () => () => {
      const buttons = next.current;
      // The list may take a moment to close the gap, and the page may move the focus itself.
      queueMicrotask(() => {
        const button = buttons?.find(({ isConnected }) => isConnected);
        if (button && isFocusLost(button)) button.focus();
      });
    },
    [],
  );

  const kind = labels.kind(fileKind(name, type));
  const known = formatBytes(bytes, { locale });
  // 0 of 0 bytes is NaN: nobody knows how far that is.
  const progress = Number.isFinite(ownProgress) ? (ownProgress as number) : null;
  const percent =
    progress === null
      ? null
      : new Intl.NumberFormat(locale, { style: "percent" }).format(
          Math.min(Math.max(progress, 0), 100) / 100,
        );
  const hasDetail = !chip && detail != null && detail !== false && detail !== "";
  const facts = [kind, formatBytes(bytes, { locale, style: "long" }), selected && labels.selected];

  const note = uploading ? (
    // The progress bar says it to screen readers.
    <span
      data-slot="file-item-size"
      aria-hidden="true"
      className="tabular-nums"
      suppressHydrationWarning
    >
      {chip ? percent : labels.uploading(percent)}
    </span>
  ) : state === "error" || missing ? (
    chip ? (
      <span
        data-slot="file-item-state"
        title={missing ? labels.missing : failure}
        className="relative flex"
      >
        {missing ? (
          <FileXIcon data-slot="file-item-state-icon" aria-hidden="true" className="size-4" />
        ) : (
          <CircleAlertIcon
            data-slot="file-item-state-icon"
            aria-hidden="true"
            className="size-4 text-destructive"
          />
        )}
        <span data-slot="file-item-words" className="sr-only">
          {missing ? labels.missing : failure}
        </span>
      </span>
    ) : (
      <span
        data-slot="file-item-state"
        className={cn(!missing && "text-destructive forced-colors:font-semibold")}
      >
        <bdi>{missing ? labels.missing : failure}</bdi>
      </span>
    )
  ) : (
    <>
      {state === "done" && (
        <>
          <CheckIcon
            data-slot="file-item-state-icon"
            aria-hidden="true"
            strokeWidth={2.5}
            className="me-1 -mt-0.5 inline size-[1.15em] text-success"
          />
          <span data-slot="file-item-words" className="sr-only">
            {labels.uploaded}
          </span>
        </>
      )}
      {/* Its long form is read after the name. Something always stands here, so the height stays. */}
      {(known || !hasDetail) && (known || !chip) && (
        <span data-slot="file-item-size" aria-hidden="true" className="tabular-nums">
          <bdi suppressHydrationWarning>{known || kind}</bdi>
        </span>
      )}
      {known && hasDetail && <span aria-hidden="true">{"\u00a0· "}</span>}
      {hasDetail && <bdi>{detail}</bdi>}
    </>
  );

  const words = (
    <Truncate at="middle" keepEnd="extension" className="max-w-full align-top">
      {name}
    </Truncate>
  );
  const opens = !missing && !disabled && (href !== undefined || nameRender !== undefined);
  const button = {
    size: buttonSizes[chip ? "sm" : size],
    variant: layout === "tile" ? "outline" : "ghost",
    disabled,
  } as const;
  const hasRetry = state === "error" && onRetry !== undefined;
  const hasActions = actions != null && actions !== false;

  return (
    <LinkArea
      ref={useMergedRefs<HTMLElement>(root, ref as ForwardedRef<HTMLElement>)}
      data-slot="file-item"
      data-layout={layout}
      data-variant={variant}
      data-size={size}
      data-state={state}
      data-selected={selected ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={cn(
        "min-w-0 text-start text-foreground transition-colors duration-150 focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2 motion-reduce:transition-none",
        layouts[layout].base,
        layouts[layout][size],
        variant === "outline" && "border border-border bg-card text-card-foreground",
        opens &&
          "hover:bg-[color-mix(in_oklab,--theme(--color-foreground)_4%,--theme(--color-card))]",
        state === "error" &&
          (variant === "outline"
            ? "border-destructive forced-colors:border-dashed"
            : "inset-ring inset-ring-destructive"),
        selected &&
          "border-primary bg-[color-mix(in_oklab,--theme(--color-primary)_8%,--theme(--color-card))] inset-ring inset-ring-primary forced-colors:outline-2 forced-colors:outline-[Highlight]",
        disabled &&
          "cursor-(--glowyx-cursor-disabled,not-allowed) opacity-60 forced-colors:text-[GrayText] forced-colors:opacity-100",
        className,
      )}
      {...props}
    >
      <FileThumb
        name={name}
        type={type}
        // At 20px nobody can tell what a picture shows.
        src={missing || (chip && size === "sm") ? undefined : src}
        size={layout === "tile" ? "full" : size}
        className={cn(
          chip && "size-5 rounded-xs",
          layout === "tile" &&
            "rounded-t-[calc(var(--glowyx-file-item-radius,var(--radius))-1px)] border-border border-b bg-muted/60",
          missing && "opacity-50",
        )}
      />
      <span
        data-slot="file-item-text"
        className={cn(
          "flex min-w-0",
          chip ? "items-center gap-1.5" : "flex-1 flex-col",
          layout === "tile" && tilePadding[size],
        )}
      >
        <span
          data-slot="file-item-name"
          className={cn(
            "min-w-0 font-medium",
            text[size].name,
            chip && "max-w-48",
            missing && "text-muted-foreground",
          )}
        >
          {opens ? (
            <LinkOverlay
              href={href}
              render={nameRender}
              className="block min-w-0 max-w-full text-start"
            >
              {words}
            </LinkOverlay>
          ) : (
            words
          )}
          <span
            data-slot="file-item-words"
            className="sr-only"
            suppressHydrationWarning
          >{`, ${facts.filter(Boolean).join(", ")}`}</span>
        </span>
        <span
          data-slot="file-item-meta"
          className={cn(
            "wrap-anywhere text-muted-foreground",
            text[size].meta,
            chip && "shrink-0 empty:hidden",
          )}
        >
          {note}
        </span>
      </span>
      {(hasActions || hasRetry || onRemove) && (
        <span
          data-slot="file-item-actions"
          className={cn(
            "flex shrink-0 items-center",
            layout === "tile" && "absolute end-1.5 top-1.5 gap-1",
            layout === "row" && "-me-1",
            // A button has room around its icon, and stands nearer to the end than a text.
            chip && "-me-1.5",
          )}
        >
          {actions}
          {hasRetry && (
            <IconButton
              {...button}
              data-slot="file-item-retry"
              label={labels.retry(name)}
              onClick={() => {
                retried.current = true;
                onRetry();
              }}
            >
              <RotateCwIcon />
            </IconButton>
          )}
          {onRemove && (
            <IconButton
              {...button}
              data-slot="file-item-remove"
              label={labels.remove(name)}
              onClick={() => {
                next.current = root.current && neighbours(root.current);
                onRemove();
              }}
            >
              <XIcon />
            </IconButton>
          )}
        </span>
      )}
      {uploading && (
        // Cuts the bar to the item's corners, which the item itself can't: it would cut the focus rings.
        <span
          data-slot="file-item-progress"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
        >
          <Progress
            value={progress}
            locale={locale}
            aria-label={labels.progress(name)}
            className={cn(
              "absolute inset-x-0 bottom-0 [&_[data-slot=progress-track]]:h-0.75 [&_[data-slot=progress-track]]:rounded-none forced-colors:[&_[data-slot=progress-track]]:border-0",
              // A small row has no more room below its text.
              size === "sm" && "[&_[data-slot=progress-track]]:h-0.5",
            )}
          />
        </span>
      )}
      {/* In the page before there is something to say. */}
      {(uploading || state === "done" || state === "error") && region}
    </LinkArea>
  );
});
