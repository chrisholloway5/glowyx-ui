"use client";

import { cn } from "cn";
import { DownloadIcon, FileTextIcon, XIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStickToBottom } from "../../hooks/use-stick-to-bottom.js";
import { downloadFile } from "../../lib/download-file.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  isActive,
  type RunStatus,
  runStatusIconClasses,
  runStatusIcons,
  toRunStatus,
} from "../../lib/run-status.js";
import { Button } from "./button.js";
import {
  MessageAction,
  MessageActionCopy,
  type MessageActionCopyProps,
  type MessageActionProps,
  MessageActions,
  type MessageActionsProps,
} from "./message-actions.js";
import { MessageVersions, type MessageVersionsProps } from "./message-versions.js";
import {
  Tabs,
  TabsContent,
  type TabsContentProps,
  TabsList,
  type TabsListProps,
  type TabsProps,
  TabsTrigger,
  type TabsTriggerProps,
} from "./tabs.js";

export interface ArtifactLabels {
  /** Default "Close". */
  close: string;
  /** For screen readers, when it opens by itself. Default "Trip plan opened beside the chat". */
  opened: (title: string) => string;
  /** In place of a preview that is still being written. Default "The preview comes when it is finished.". */
  waiting: string;
  /** Above an older version. `version` counts from 1. Default "This is version 1 of 3.". */
  older: (version: number, count: number) => string;
  /** Default "Back to the latest". */
  latest: string;
  /** For screen readers, beside `latest`, once one has come meanwhile. Default "a new one has come". */
  newer: string;
  /** Default "Restore". */
  restore: string;
  /** Above a version that broke off. Default "This didn't get finished.". */
  broken: string;
  /** Above the version before one that broke off. Default "The last change didn't get finished. This is the version before it.". */
  kept: string;
  /** Default "Try again". */
  retry: string;
}

const english: ArtifactLabels = {
  close: "Close",
  opened: (title) => `${title} opened beside the chat`,
  waiting: "The preview comes when it is finished.",
  older: (version, count) => `This is version ${version} of ${count}.`,
  latest: "Back to the latest",
  newer: "a new one has come",
  restore: "Restore",
  broken: "This didn't get finished.",
  kept: "The last change didn't get finished. This is the version before it.",
  retry: "Try again",
};

export interface ArtifactOwnProps {
  /** What it is called. It names the region. */
  title: string;
  /** What it is, in a word: "Document", "Page", "Table". */
  kind?: string | undefined;
  /** Where the latest version is. While it is `"running"`, a preview waits. Default `"done"`. */
  status?: RunStatus | undefined;
  /** `"panel"` fills the height it gets and has a line at its start, `"card"` has a border. Default `"panel"`. */
  variant?: "panel" | "card" | undefined;
  /** How large the header and its buttons are. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Shows a cross and runs when it is pressed. The focus has gone back to the card by then. */
  onClose?: (() => void) | undefined;
  /** The view that the reader has chosen, when you keep it. `null`: none yet, so it follows the status. */
  view?: string | null | undefined;
  /** The view of what is finished, until the reader chooses one. Default `"preview"`. */
  defaultView?: string | undefined;
  /** The view of what is being written, until the reader chooses one. Default `"source"`. */
  writingView?: string | undefined;
  /** Runs when the reader chooses a view. */
  onViewChange?: ((view: string) => void) | undefined;
  /** How many versions there are, with the one that is being written. Default `1`. */
  versions?: number | undefined;
  /** The version on the screen, from 0, when you keep it. `null`: always the latest. */
  version?: number | null | undefined;
  /** Runs when the reader goes to another version, with `null` for the latest. */
  onVersionChange?: ((version: number | null) => void) | undefined;
  /** Shows Restore above an older version. Add a copy of it as the latest one. */
  onRestore?: ((version: number) => void) | undefined;
  /** Shows a button beside the note that a version broke off. */
  onRetry?: (() => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<ArtifactLabels> | undefined;
}

export type ArtifactProps = ArtifactOwnProps &
  Omit<TabsProps, keyof ArtifactOwnProps | "value" | "defaultValue" | "onValueChange">;

interface Shared
  extends Pick<ArtifactOwnProps, "title" | "kind" | "onClose" | "onRestore" | "onRetry"> {
  id: string;
  size: "sm" | "md";
  words: ArtifactLabels;
  view: string;
  count: number;
  /** The version on the screen, and the last one that is whole or being written. */
  shown: number;
  latest: number;
  hasNew: boolean;
  isBroken: boolean;
  /** Whether the version on the screen is being written. */
  isWriting: boolean;
  go: (version: number) => void;
  heading: RefObject<HTMLHeadingElement | null>;
  /** How far each view was scrolled. */
  places: Map<string, number>;
}

const Context = createContext<Shared | null>(null);

function useArtifact(part: string): Shared {
  const shared = useContext(Context);
  if (!shared) throw new Error(`Glowyx UI: ${part} must be used inside Artifact.`);
  return shared;
}

/**
 * The card that was pressed last, until an Artifact has opened for it. Safari gives a button that is
 * clicked no focus, so the page can't be asked.
 */
let pressed: HTMLElement | null = null;

/**
 * What the assistant has made, beside the chat: a document, a page, a table. Its place on the page is
 * yours. With several of them give each its own `key`.
 */
export const Artifact = forwardRef<HTMLDivElement, ArtifactProps>(function Artifact(
  {
    title,
    kind,
    status: statusProp = "done",
    variant = "panel",
    size = "md",
    onClose,
    view: viewProp,
    defaultView = "preview",
    writingView = "source",
    onViewChange,
    versions = 1,
    version: versionProp,
    onVersionChange,
    onRestore,
    onRetry,
    labels,
    className,
    children,
    ...props
  },
  ref,
) {
  const id = useId();
  const status = toRunStatus(statusProp);
  const isBroken = status === "error";
  const count = Math.max(1, versions);
  const [chosen, setChosen] = useControllableState<string | null>({
    value: viewProp,
    defaultValue: null,
    onValueChange: (next) => next !== null && onViewChange?.(next),
    name: "view",
  });
  const [held, setHeld] = useControllableState<number | null>({
    value: versionProp,
    defaultValue: null,
    onValueChange: onVersionChange,
    name: "version",
  });

  // What broke off is kept, and the one before it is what people work with.
  const latest = isBroken && count > 1 ? count - 2 : count - 1;
  const shown = held === null ? latest : Math.min(Math.max(0, held), count - 1);
  const isWriting = isActive(status) && shown === count - 1;
  const view = chosen ?? (isWriting ? writingView : defaultView);
  /** How many there were as the reader left the latest one. */
  const [seen, setSeen] = useState(count);
  if (shown >= latest && seen !== count) setSeen(count);

  const heading = useRef<HTMLHeadingElement>(null);
  const [places] = useState(() => new Map<string, number>());
  const words: ArtifactLabels = useMemo(() => {
    const given = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
    return { ...english, ...Object.fromEntries(given) };
  }, [labels]);
  const { announce, region } = useAnnounce();

  /** The card that opened it. */
  const origin = useRef<HTMLElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    const card = pressed;
    if (!card) return;
    pressed = null;
    origin.current = card;
    const active = document.activeElement;
    // Whoever has gone on since the press stays where they are.
    if (active && active !== document.body && active !== card) return;
    heading.current?.focus({ preventScroll: true });
  });
  const isLate = useRef(useHydrated());
  const opened = useRef(words.opened(title));
  useEffect(() => {
    // One that was in the page from the start has not opened.
    if (isLate.current && !origin.current) announce(opened.current);
  }, [announce]);
  const failure = !isBroken ? "" : latest === count - 1 ? words.broken : words.kept;
  const before = useRef(failure);
  useEffect(() => {
    if (failure && !before.current) announce(failure);
    before.current = failure;
  }, [failure, announce]);

  const close = () => {
    const card = origin.current?.isConnected
      ? origin.current
      : document.querySelector<HTMLElement>("[data-slot=artifact-card][data-active]");
    card?.focus();
    onClose?.();
  };
  const go = (version: number) => setHeld(version === latest ? null : version);

  const shared: Shared = {
    ...{ id, title, kind, size, words, view, count, shown, latest, isBroken, isWriting },
    ...{ go, heading, places, onRestore, onRetry },
    hasNew: count > seen,
    onClose: onClose && close,
  };
  return (
    <Context.Provider value={shared}>
      <Tabs
        ref={ref}
        render={<section />}
        data-slot="artifact"
        data-variant={variant}
        data-status={status}
        aria-labelledby={`${id}-title`}
        value={view}
        onValueChange={(next: string) => setChosen(next)}
        className={mergeClassName(
          cn(
            "min-h-0 w-full flex-col gap-0 overflow-hidden border-border bg-card text-card-foreground",
            variant === "panel"
              ? "h-full border-s"
              : "max-h-(--glowyx-artifact-height,36rem) rounded-(--glowyx-artifact-radius,var(--radius)) border",
          ),
          className,
        )}
        {...props}
      >
        {children}
        {region}
      </Tabs>
    </Context.Provider>
  );
});

/** What there is to say about the version on the screen. */
function Note() {
  const { shown, latest, count, isBroken, hasNew, words, go, heading, onRestore, onRetry } =
    useArtifact("ArtifactHeader");
  const isOlder = shown < latest;
  if (!isOlder && !isBroken) return null;
  // The button that was pressed goes with the note.
  const leave = () => heading.current?.focus({ preventScroll: true });
  return (
    <div
      data-slot="artifact-note"
      className="flex flex-wrap items-center gap-x-2 gap-y-1 border-border border-t bg-muted px-3 py-1.5 text-sm"
    >
      <span data-slot="artifact-note-text" className="min-w-0 flex-[1_1_12rem]">
        {isOlder ? words.older(shown + 1, count) : shown === count - 1 ? words.broken : words.kept}
      </span>
      {isOlder ? (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              go(latest);
              leave();
            }}
          >
            {words.latest}
            {hasNew && (
              <>
                <span
                  aria-hidden="true"
                  data-slot="artifact-dot"
                  className="size-2 rounded-full bg-primary forced-colors:bg-[Highlight]"
                />
                <span data-slot="artifact-dot-text" className="sr-only">
                  , {words.newer}
                </span>
              </>
            )}
          </Button>
          {onRestore && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onRestore(shown);
                go(latest);
                leave();
              }}
            >
              {words.restore}
            </Button>
          )}
        </>
      ) : (
        onRetry && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              go(latest);
              onRetry();
              leave();
            }}
          >
            {words.retry}
          </Button>
        )
      )}
    </div>
  );
}

export type ArtifactHeaderProps = PartProps<"header">;

/** The row at the top, with the cross at its end. Below it stands what there is to say about a version. */
export const ArtifactHeader = forwardRef<HTMLElement, ArtifactHeaderProps>(function ArtifactHeader(
  { children, ...props },
  ref,
) {
  const { size, words, onClose } = useArtifact("ArtifactHeader");
  return usePart(
    "header",
    "artifact-header",
    "@container shrink-0 border-border border-b",
    {
      ...props,
      children: (
        <>
          <div
            data-slot="artifact-row"
            className={cn(
              "flex flex-wrap items-center gap-x-2 gap-y-1 ps-3 pe-2",
              size === "sm" ? "min-h-10 py-1" : "min-h-12 py-1.5",
            )}
          >
            {children}
            {onClose && (
              <Button
                variant="ghost"
                size={size === "sm" ? "icon-xs" : "icon-sm"}
                aria-label={words.close}
                onClick={onClose}
              >
                <XIcon aria-hidden="true" data-slot="artifact-icon" />
              </Button>
            )}
          </div>
          <Note />
        </>
      ),
    },
    ref,
  );
});

export interface ArtifactTitleOwnProps {
  /** The level of the heading. Default `2`. */
  level?: 2 | 3 | 4 | 5 | 6 | undefined;
}
export type ArtifactTitleProps = ArtifactTitleOwnProps & Omit<PartProps<"div">, "children">;

/** The title as a heading, cut when it is too long, and the kind beside it. */
export const ArtifactTitle = forwardRef<HTMLElement, ArtifactTitleProps>(function ArtifactTitle(
  { level = 2, ...props },
  ref,
) {
  const { id, title, kind, size, heading } = useArtifact("ArtifactTitle");
  const Heading = `h${level}` as "h2";
  return usePart(
    "div",
    "artifact-title",
    cn(
      "flex min-w-0 flex-[1_1_6rem] items-baseline gap-2",
      size === "sm" ? "text-[0.8125rem]/5" : "text-sm",
    ),
    {
      ...props,
      children: (
        <>
          <Heading
            ref={heading as RefObject<HTMLHeadingElement>}
            id={`${id}-title`}
            tabIndex={-1}
            title={title}
            data-slot="artifact-heading"
            className="m-0 min-w-0 truncate rounded-sm font-medium text-[length:inherit] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset"
          >
            {title}
          </Heading>
          {kind && (
            // In a narrow panel the title needs the room.
            <span
              data-slot="artifact-kind"
              className="shrink-0 text-muted-foreground @max-sm:hidden"
            >
              {kind}
            </span>
          )}
        </>
      ),
    },
    ref,
  );
});

export interface ArtifactTabsOwnProps {
  /** The name of the tabs for screen readers. Default `"View"`. */
  label?: string | undefined;
}
export type ArtifactTabsProps = ArtifactTabsOwnProps & TabsListProps;

/** The views to choose from. In a narrow panel they get a row of their own. */
export const ArtifactTabs = forwardRef<HTMLDivElement, ArtifactTabsProps>(function ArtifactTabs(
  { label = "View", ...props },
  ref,
) {
  useArtifact("ArtifactTabs");
  return (
    <div
      data-slot="artifact-tabs"
      className="flex min-w-0 @max-md:order-1 @max-md:basis-full @max-md:pb-1"
    >
      <TabsList ref={ref} size="sm" aria-label={label} {...props} />
    </div>
  );
});

export type ArtifactTabProps = TabsTriggerProps;

/** One view. Its `value` names the ArtifactContent that it shows. */
export const ArtifactTab = TabsTrigger;

export type ArtifactActionsProps = MessageActionsProps;

/** The buttons at the end of the header. Any MessageAction can stand here. */
export const ArtifactActions = forwardRef<HTMLDivElement, ArtifactActionsProps>(
  function ArtifactActions({ label = "Actions", ...props }, ref) {
    const { size } = useArtifact("ArtifactActions");
    return <MessageActions ref={ref} size={size} label={label} {...props} />;
  },
);

export type ArtifactVersionsProps = Omit<
  MessageVersionsProps,
  "count" | "index" | "defaultIndex" | "onIndexChange"
>;

/** Two arrows that go through the versions, in ArtifactActions. With one version it shows nothing. */
export const ArtifactVersions = forwardRef<HTMLDivElement, ArtifactVersionsProps>(
  function ArtifactVersions(props, ref) {
    const { count, shown, go } = useArtifact("ArtifactVersions");
    return <MessageVersions ref={ref} count={count} index={shown} onIndexChange={go} {...props} />;
  },
);

export interface ArtifactCopyOwnProps {
  /** The text of a version, which counts from 0. */
  text: (version: number) => string | Promise<string>;
}
export type ArtifactCopyProps = ArtifactCopyOwnProps & Omit<MessageActionCopyProps, "text">;

/** Copies the version on the screen, also when there is a later one. */
export const ArtifactCopy = forwardRef<HTMLButtonElement, ArtifactCopyProps>(function ArtifactCopy(
  { text, ...props },
  ref,
) {
  const { shown } = useArtifact("ArtifactCopy");
  return <MessageActionCopy ref={ref} text={() => text(shown)} {...props} />;
});

export interface ArtifactDownloadOwnProps {
  /** The content of a version, which counts from 0. */
  file: (version: number) => Blob | string | object;
  /** The name of the file, with its ending. */
  fileName: string | ((version: number) => string);
  /** Its name, and the word of its tooltip. Default `"Download"`. */
  label?: string | undefined;
}
export type ArtifactDownloadProps = ArtifactDownloadOwnProps &
  Omit<MessageActionProps, keyof ArtifactDownloadOwnProps>;

/** Saves the version on the screen as a file. */
export const ArtifactDownload = forwardRef<HTMLButtonElement, ArtifactDownloadProps>(
  function ArtifactDownload({ file, fileName, label = "Download", onClick, ...props }, ref) {
    const { shown } = useArtifact("ArtifactDownload");
    return (
      <MessageAction
        ref={ref}
        label={label}
        icon={<DownloadIcon aria-hidden="true" data-slot="artifact-icon" />}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          downloadFile(file(shown), typeof fileName === "string" ? fileName : fileName(shown));
        }}
        {...props}
      />
    );
  },
);

export interface ArtifactContentOwnProps {
  /** The view it belongs to. Without it, it is always there, for an artifact that has no tabs. */
  value?: string | undefined;
  /**
   * Shows it while it is being written and keeps its end in view. Without it a text says that it is
   * still to come. Default: `true`, and `false` for the view `"preview"`.
   */
  live?: boolean | undefined;
  /** The content, or a function that gets the version on the screen, from 0. */
  children?: (ReactNode | ((version: number) => ReactNode)) | undefined;
}
export type ArtifactContentProps = ArtifactContentOwnProps &
  Pick<TabsContentProps, "keepMounted"> &
  Omit<PartProps<"div">, keyof ArtifactContentOwnProps | "render">;

interface BodyProps {
  isView: boolean;
  bodyRef: Ref<HTMLDivElement>;
  children?: ReactNode | undefined;
}

/** What scrolls. When its view goes by itself, as the source does once it is written, the next one gets its focus. */
function Body({ isView, bodyRef, children }: BodyProps) {
  const { heading } = useArtifact("ArtifactContent");
  const own = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs<HTMLDivElement>(own, bodyRef);
  useIsomorphicLayoutEffect(() => {
    if (!isView) return undefined;
    const panel = own.current?.closest("[data-slot=artifact-content]");
    const root = panel?.closest("[data-slot=artifact]");
    return () => {
      const { activeElement } = document;
      if (!panel?.contains(activeElement)) return;
      queueMicrotask(() => {
        const now = document.activeElement;
        // Somebody else may have moved it by now.
        if (now !== document.body && now !== activeElement) return;
        const next = root?.querySelector<HTMLElement>("[data-slot=artifact-content]:not([hidden])");
        (next ?? heading.current)?.focus({ preventScroll: true });
      });
    };
  }, [isView, heading]);
  return (
    <div ref={ref} data-slot="artifact-body" className="min-h-full">
      {children}
    </div>
  );
}

/** One view, which scrolls by itself and is found where it was left. */
export const ArtifactContent = forwardRef<HTMLDivElement, ArtifactContentProps>(
  function ArtifactContent(
    { value, live = value !== "preview", className, children, onScroll, keepMounted, ...props },
    ref,
  ) {
    const { id, view, shown, isWriting, words, places } = useArtifact("ArtifactContent");
    const place = value ?? "";
    const isWaiting = isWriting && !live;
    const isOnScreen = !isWaiting && (value === undefined || value === view);
    const { viewportRef, contentRef } = useStickToBottom({ enabled: isWriting && live });
    const box = useRef<HTMLDivElement>(null);
    const setBox = useMergedRefs<HTMLDivElement>(box, viewportRef, ref);

    /** Kept at its end while it is written, so there is no place to go back to. */
    const isFollowed = useRef(isWriting);
    useIsomorphicLayoutEffect(() => {
      isFollowed.current = isWriting;
    }, [isWriting]);
    useIsomorphicLayoutEffect(() => {
      const last = places.get(place);
      if (isOnScreen && !isFollowed.current && box.current && last) box.current.scrollTop = last;
    }, [isOnScreen, place, places]);

    const shared: PartProps<"div"> = {
      ...props,
      className: cn(
        "min-h-0 min-w-0 flex-1 overflow-auto rounded-none p-4 wrap-break-word focus-visible:outline-hidden",
        "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset data-ending-style:hidden",
        className,
      ),
      onScroll: (event) => {
        onScroll?.(event);
        const { target, currentTarget } = event;
        if (isOnScreen && target === currentTarget) places.set(place, currentTarget.scrollTop);
      },
      children: (
        <Body isView={value === undefined || value === view} bodyRef={contentRef}>
          {isWaiting ? (
            <p data-slot="artifact-waiting" className="m-0 text-muted-foreground text-sm">
              {words.waiting}
            </p>
          ) : typeof children === "function" ? (
            children(shown)
          ) : (
            children
          )}
        </Body>
      ),
    };
    const own = { "data-slot": "artifact-content" };
    return value === undefined ? (
      // It scrolls, so the keys have to get to it.
      <div
        ref={setBox}
        {...{ role: "group", "aria-labelledby": `${id}-title`, tabIndex: 0 }}
        {...own}
        {...shared}
      />
    ) : (
      <TabsContent ref={setBox} {...{ value, keepMounted }} {...own} {...shared} />
    );
  },
);

export interface ArtifactCardOwnProps {
  /** What it is called. */
  title: string;
  /** What it is, in a word: "Document", "Page", "Table". */
  kind?: string | undefined;
  /** Where it is. Default `"done"`. */
  status?: RunStatus | undefined;
  /** Whether it is the one that is open. */
  active?: boolean | undefined;
  /** How many lines have been written so far. Shown while it is being written. */
  lines?: number | undefined;
  /** Which version it is, from 1. */
  version?: number | undefined;
  /** In place of the sheet of paper. */
  icon?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<ArtifactCardLabels> | undefined;
}

export interface ArtifactCardLabels {
  /** Default "Writing". */
  writing: string;
  /** Default "48 lines". */
  lines: (count: number) => string;
  /** Default "version 2". */
  version: (version: number) => string;
  /** Default "Not finished". */
  broken: string;
}

const englishCard: ArtifactCardLabels = {
  writing: "Writing",
  lines: (count) => (count === 1 ? "1 line" : `${count} lines`),
  version: (version) => `version ${version}`,
  broken: "Not finished",
};

export type ArtifactCardProps = ArtifactCardOwnProps &
  Omit<PartProps<"button">, keyof ArtifactCardOwnProps | "children">;

/** The tile in the chat that opens an Artifact. The focus comes back to it when that is closed. */
export const ArtifactCard = forwardRef<HTMLElement, ArtifactCardProps>(function ArtifactCard(
  {
    title,
    kind,
    status: statusProp = "done",
    active,
    lines,
    version,
    icon = <FileTextIcon aria-hidden="true" data-slot="artifact-icon" />,
    labels,
    onClick,
    ...props
  },
  ref,
) {
  const given = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
  const words: ArtifactCardLabels = { ...englishCard, ...Object.fromEntries(given) };
  const status = toRunStatus(statusProp);
  const isWriting = isActive(status);
  const StatusIcon = runStatusIcons[status];
  const facts = isWriting
    ? [words.writing]
    : status === "error"
      ? [kind, words.broken]
      : [kind, version !== undefined && words.version(version)];
  return usePart(
    "button",
    "artifact-card",
    cn(
      "flex w-full min-w-0 max-w-sm cursor-(--glowyx-cursor-action,pointer) items-center gap-3 rounded-(--glowyx-artifact-radius,var(--radius)) border border-border bg-card p-3 text-start text-card-foreground text-sm transition-[background-color,border-color] duration-150 motion-reduce:transition-none",
      "hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      "data-active:border-primary forced-colors:data-active:border-[Highlight]",
    ),
    {
      ...props,
      onClick: (event) => {
        // One that is open already is closed by this press, or stays as it is.
        pressed = active ? null : event.currentTarget;
        onClick?.(event);
      },
      children: (
        <>
          <span
            data-slot="artifact-card-icon"
            className="grid size-10 shrink-0 place-items-center rounded-[calc(var(--glowyx-artifact-radius,var(--radius))*0.6)] bg-muted text-muted-foreground forced-colors:border [&_svg:not([class*='size-'])]:size-5"
          >
            {isWriting || status === "error" ? (
              <StatusIcon
                aria-hidden="true"
                data-slot="artifact-card-status"
                className={cn("size-5", runStatusIconClasses[status])}
              />
            ) : (
              icon
            )}
          </span>
          <span data-slot="artifact-card-text" className="grid min-w-0 flex-1">
            <span data-slot="artifact-card-title" className="truncate font-medium" title={title}>
              {title}
            </span>
            <span
              data-slot="artifact-card-facts"
              className="truncate text-muted-foreground text-xs"
            >
              {facts.filter(Boolean).join(", ")}
              {isWriting && lines !== undefined && (
                // The name of the button would change with every line.
                <span aria-hidden="true" data-slot="artifact-card-lines" className="tabular-nums">
                  {`, ${words.lines(lines)}`}
                </span>
              )}
            </span>
          </span>
        </>
      ),
    },
    ref,
    {
      type: "button",
      "aria-expanded": active,
      "data-active": active ? "" : undefined,
      "data-status": status,
    },
  );
});
