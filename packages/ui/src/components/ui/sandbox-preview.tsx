"use client";

import { cn } from "cn";
import {
  ChevronDownIcon,
  MonitorIcon,
  PlayIcon,
  RotateCwIcon,
  SmartphoneIcon,
  SquareIcon,
  TabletIcon,
} from "lucide-react";
import { createContext, forwardRef, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDebouncedValue } from "../../hooks/use-debounced-value.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { safeUrl } from "../../lib/safe-url.js";
import {
  type SandboxNews,
  type SandboxPageLine,
  type SandboxPageOptions,
  sandboxNews,
  sandboxPage,
  sandboxTokens,
} from "../../lib/sandbox-page.js";
import { Button } from "./button.js";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleProps,
  CollapsibleTrigger,
} from "./collapsible.js";
import { IconButton } from "./icon-button.js";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.js";
import { Spinner } from "./spinner.js";

export type SandboxPreviewDevice = "full" | "tablet" | "phone";

/** The words of SandboxPreview. */
export interface SandboxPreviewLabels {
  /** Starts the page. Default "Run". */
  run: string;
  /** Takes the page out of its frame. Default "Stop". */
  stop: string;
  /** Default "Reload". */
  reload: string;
  /** For screen readers, once the page is there after somebody has run or reloaded it. Default "The page has loaded". */
  loaded: string;
  /** The name of the three widths. Default "Width". */
  width: string;
  /** Default "Full width". */
  full: string;
  /** Default "Tablet". */
  tablet: string;
  /** Default "Phone". */
  phone: string;
  /** A button before the frame, for people with a keyboard. Default "Skip the preview". */
  skip: string;
  /** Behind the frame, for screen readers: where that button leads. Default "End of the preview". */
  end: string;
  /** Default "Console". */
  console: string;
  /** On the console's button. Default "2 errors". */
  errors: (count: number) => string;
  /** In the console while it is empty. Default "Nothing yet". */
  empty: string;
  /** Before a line with an error, for screen readers. Default "Error". */
  error: string;
  /** Before a line with a warning, for screen readers. Default "Warning". */
  warning: string;
  /** For an address that the page may not reach. Default "Blocked: https://example.com". */
  blocked: (address: string) => string;
  /** Default "The page tried to go elsewhere. Reload it to get it back". */
  left: string;
  /** Default "The page’s scripts can’t run here: this site’s own content policy forbids them". */
  silent: string;
}

const english: SandboxPreviewLabels = {
  run: "Run",
  stop: "Stop",
  reload: "Reload",
  loaded: "The page has loaded",
  width: "Width",
  full: "Full width",
  tablet: "Tablet",
  phone: "Phone",
  skip: "Skip the preview",
  end: "End of the preview",
  console: "Console",
  errors: (count) => (count === 1 ? "1 error" : `${count} errors`),
  empty: "Nothing yet",
  error: "Error",
  warning: "Warning",
  blocked: (address) => `Blocked: ${address}`,
  left: "The page tried to go elsewhere. Reload it to get it back",
  silent: "The page’s scripts can’t run here: this site’s own content policy forbids them",
};

/** The console keeps so many lines. The oldest goes first. */
const MOST = 200;
/** How long the page's text has to rest before it is loaded anew, in ms. */
const REST = 300;
/** How long after its frame has loaded a page is taken to have no scripts that run, in ms. */
const SILENCE = 1500;

const widths = { tablet: 768, phone: 390 };

interface Run {
  /** Which run it is of. What was said in another one doesn't count. */
  key: string;
  isReady: boolean;
  lines: readonly SandboxPageLine[];
}

interface Preview {
  title: string;
  variant: "framed" | "plain";
  device: SandboxPreviewDevice;
  setDevice: (device: SandboxPreviewDevice) => void;
  labels: SandboxPreviewLabels;
  state: "idle" | "loading" | "running";
  /** Whether the page has a frame. A server gives it none. */
  isOn: boolean;
  lines: readonly SandboxPageLine[];
  errors: number;
  start: () => void;
  stop: () => void;
  /** Another one for each run: the frame is made anew. */
  runKey: string;
  /** What the frame shows and what it may, or nothing where there is nothing to show. */
  frame: { srcDoc?: string; src?: string; sandbox: string } | undefined;
  hear: (runKey: string, news: SandboxNews | "silent") => void;
}

const PreviewContext = createContext<Preview | null>(null);
function usePreview(part: string): Preview {
  const preview = useContext(PreviewContext);
  if (!preview) throw new Error(`Glowyx UI: ${part} must be used inside SandboxPreview.`);
  return preview;
}

export interface SandboxPreviewOwnProps extends SandboxPageOptions {
  /** What the page is: the name of its frame. */
  title: string;
  /** The page, as HTML. New HTML loads it anew once it hasn't changed for 300 ms. */
  html?: string | undefined;
  /**
   * The address of a page, in place of `html`. `network` doesn't hold for it, and the console stays
   * empty: both work through the page's own text.
   */
  src?: string | undefined;
  /** How wide the page is: as wide as there is room, 768 or 390px. Where there is less, it is drawn smaller. */
  device?: SandboxPreviewDevice | undefined;
  /** Default `"full"`. */
  defaultDevice?: SandboxPreviewDevice | undefined;
  onDeviceChange?: ((device: SandboxPreviewDevice) => void) | undefined;
  /** `false` waits for a press on Run, also after new HTML. Default `true`. */
  autoRun?: boolean | undefined;
  /** Another value loads the page anew. */
  reloadKey?: string | number | undefined;
  /** `"framed"` is a card, `"plain"` has no line around it. Default `"framed"`. */
  variant?: "framed" | "plain" | undefined;
  /** Called with what the page sends to its parent with `postMessage`. A stranger wrote it: check it. */
  onMessage?: ((data: unknown) => void) | undefined;
  /** Called with each error in the page, such as to hand it back to the model. */
  onError?: ((error: SandboxPageLine) => void) | undefined;
  /** The words it writes itself. */
  labels?: Partial<SandboxPreviewLabels> | undefined;
}
export type SandboxPreviewProps = SandboxPreviewOwnProps &
  Omit<PartProps<"div">, keyof SandboxPreviewOwnProps>;

/**
 * Runs a page that a model wrote, or another stranger, cut off from yours: it reads none of your page, your
 * cookies and your storage, and reaches no other address. Without children it has a bar, the page and a console.
 */
export const SandboxPreview = forwardRef<HTMLElement, SandboxPreviewProps>(function SandboxPreview(
  {
    title,
    html,
    src,
    allow = ["scripts", "forms"],
    network = false,
    device: deviceProp,
    defaultDevice = "full",
    onDeviceChange,
    autoRun = true,
    reloadKey = "",
    variant = "framed",
    onMessage,
    onError,
    labels: labelsProp,
    children,
    ...props
  },
  ref,
) {
  const [device, setDevice] = useControllableState({
    value: deviceProp,
    defaultValue: defaultDevice,
    onValueChange: onDeviceChange,
    name: "device",
  });
  const labels = useMemo(() => ({ ...english, ...labelsProp }), [labelsProp]);

  // Lists are often written into the props, and are new ones each time.
  const rights = JSON.stringify([allow, network]);
  const settled = useDebouncedValue(html, REST);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another title alone doesn't load the page anew
  const frame = useMemo(() => {
    const [allow, network] = JSON.parse(rights) as [
      NonNullable<SandboxPageOptions["allow"]>,
      SandboxPageOptions["network"],
    ];
    if (settled !== undefined) {
      return {
        srcDoc: sandboxPage(settled, { allow, network, title }),
        // Ours needs a script. What the page may is on the frame within.
        sandbox: sandboxTokens(["scripts", ...allow]),
      };
    }
    const address = safeUrl(src, { schemes: ["http", "https", "blob"] });
    return address ? { src: address.href, sandbox: sandboxTokens(allow) } : undefined;
  }, [settled, src, rights]); // eslint-disable-line -- as said above

  // Each run has a frame of its own: after a press, for another `reloadKey` and for another text.
  const [asked, setAsked] = useState<{ frame: unknown; reloadKey: unknown; isOn: boolean }>();
  const [round, setRound] = useState(0);
  const isForThis = asked?.frame === frame && asked?.reloadKey === reloadKey;
  const isHydrated = useHydrated();
  const isOn =
    isHydrated &&
    frame !== undefined &&
    (autoRun ? (asked?.isOn ?? true) : isForThis && asked?.isOn === true);
  const [page, setPage] = useState({ frame, count: 0 });
  if (page.frame !== frame) setPage({ frame, count: page.count + 1 });
  const runKey = `${page.count} ${round} ${reloadKey}`;

  const [run, setRun] = useState<Run>({ key: "", isReady: false, lines: [] });
  const now = run.key === runKey ? run : { isReady: false, lines: [] };
  const { announce, region } = useAnnounce({ delay: 100 });
  const isAwaited = useRef(false);

  const hear = useStableCallback((key: string, news: SandboxNews | "silent") => {
    if (key !== runKey) return;
    const add = (lines: readonly SandboxPageLine[], isReady = now.isReady) =>
      setRun((last) => ({
        key,
        isReady: isReady || (last.key === key && last.isReady),
        lines: [...(last.key === key ? last.lines : []), ...lines].slice(-MOST),
      }));
    if (news === "silent") {
      if (!now.isReady) add([{ level: "warn", text: labels.silent }], true);
    } else if (news.kind === "message") {
      onMessage?.(news.data);
    } else if (news.kind === "lines") {
      add(news.lines);
      for (const line of news.lines) if (line.level === "error") onError?.(line);
    } else {
      add(news.kind === "left" ? [{ level: "warn", text: labels.left }] : [], true);
      if (isAwaited.current) announce(labels.loaded);
      isAwaited.current = false;
    }
  });

  const start = useStableCallback(() => {
    isAwaited.current = true;
    setRound(round + 1);
    setAsked({ frame, reloadKey, isOn: true });
  });
  const stop = useStableCallback(() => {
    setRound(round + 1);
    setAsked({ frame, reloadKey, isOn: false });
  });

  const isExpected = !isHydrated && autoRun && frame !== undefined;
  const state = isOn && now.isReady ? "running" : isOn || isExpected ? "loading" : "idle";
  const { lines } = now;
  const preview = useMemo<Preview>(
    () => ({
      title,
      variant,
      device,
      setDevice,
      labels,
      state,
      isOn,
      lines,
      errors: lines.filter(({ level }) => level === "error").length,
      start,
      stop,
      runKey,
      frame,
      hear,
    }),
    [
      title,
      variant,
      device,
      setDevice,
      labels,
      state,
      isOn,
      lines,
      start,
      stop,
      runKey,
      frame,
      hear,
    ],
  );

  return usePart(
    "div",
    "sandbox-preview",
    cn(
      "flex min-w-0 flex-col overflow-hidden text-foreground text-sm",
      variant === "framed"
        ? "rounded-(--glowyx-radius-card,calc(var(--radius)*1.25)) border border-border bg-card text-card-foreground"
        : "gap-2",
    ),
    {
      ...props,
      children: (
        <PreviewContext.Provider value={preview}>
          {children ?? (
            <>
              <SandboxPreviewBar />
              <SandboxPreviewFrame />
              {html !== undefined && <SandboxPreviewConsole />}
            </>
          )}
          {region}
        </PreviewContext.Provider>
      ),
    },
    ref,
    { "data-variant": variant, "data-state": state, "data-device": device },
  );
});

export type SandboxPreviewBarProps = PartProps<"div">;

/** Run or reload, stop, the page's title and the three widths. Its children come last, such as a button that copies. */
export const SandboxPreviewBar = forwardRef<HTMLElement, SandboxPreviewBarProps>(
  function SandboxPreviewBar({ children, ...props }, ref) {
    const { title, variant, device, setDevice, labels, state, frame, start, stop } =
      usePreview("SandboxPreviewBar");
    const isIdle = state === "idle";
    return usePart(
      "div",
      "sandbox-preview-bar",
      cn(
        "@container/sandbox-bar box-border flex min-h-10 shrink-0 items-center gap-1 bg-muted px-1 py-0.5",
        variant === "framed" ? "border-border border-b" : "rounded-lg",
      ),
      {
        ...props,
        children: (
          <>
            {/* One button in both states, so that it keeps the focus. */}
            <IconButton
              size="sm"
              label={isIdle ? labels.run : labels.reload}
              tooltipSide="bottom"
              disabled={!frame}
              onClick={start}
            >
              {isIdle ? <PlayIcon /> : <RotateCwIcon />}
            </IconButton>
            <IconButton
              size="sm"
              label={labels.stop}
              tooltipSide="bottom"
              disabled={isIdle}
              focusableWhenDisabled
              onClick={stop}
            >
              <SquareIcon />
            </IconButton>
            <span
              data-slot="sandbox-preview-title"
              dir="auto"
              // Two letters of a title say nothing. It is the name of the frame too.
              className="min-w-0 flex-1 truncate @max-xs/sandbox-bar:invisible rounded-full border border-border bg-background px-3 py-0.5 text-center text-muted-foreground text-xs leading-5"
            >
              {title}
            </span>
            <SegmentedControl<SandboxPreviewDevice>
              size="sm"
              aria-label={labels.width}
              value={device}
              onValueChange={(next) => setDevice(next)}
              className="shrink-0"
            >
              <SegmentedControlItem value="full" aria-label={labels.full}>
                <MonitorIcon data-slot="sandbox-preview-icon" aria-hidden />
              </SegmentedControlItem>
              <SegmentedControlItem value="tablet" aria-label={labels.tablet}>
                <TabletIcon data-slot="sandbox-preview-icon" aria-hidden />
              </SegmentedControlItem>
              <SegmentedControlItem value="phone" aria-label={labels.phone}>
                <SmartphoneIcon data-slot="sandbox-preview-icon" aria-hidden />
              </SegmentedControlItem>
            </SegmentedControl>
            {children}
          </>
        ),
      },
      ref,
    );
  },
);

/** The room around a page of a given width, in px. */
const EDGE = 16;

/** The frame of one run. Another run gets another one, so nothing of the last is left. */
function Page({ stage }: { stage: { width: number; height: number } | undefined }) {
  const { title, device, runKey, frame, hear } = usePreview("SandboxPreviewFrame");
  const element = useRef<HTMLIFrameElement>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const isOurs = frame?.srcDoc !== undefined;

  // Before the paint, as the page may be there soon after.
  useIsomorphicLayoutEffect(() => {
    const view = element.current?.ownerDocument.defaultView;
    const listen = ({ source, data }: MessageEvent) => {
      if (!source || source !== element.current?.contentWindow) return;
      const news = isOurs ? sandboxNews(data) : ({ kind: "message", data } as const);
      if (news) hear(runKey, news);
    };
    view?.addEventListener("message", listen);
    return () => view?.removeEventListener("message", listen);
  }, [isOurs, runKey, hear]);

  // A frame is never `:focus`, whatever has the focus in it. So it is marked by hand, once Tab leads in.
  useEffect(() => {
    const own = element.current?.ownerDocument;
    const view = own?.defaultView;
    let isTab = false;
    const look = () => {
      const ground = element.current?.parentElement;
      if (own?.activeElement !== element.current) ground?.removeAttribute("data-focus-within");
      else if (isTab) ground?.setAttribute("data-focus-within", "");
    };
    const press = ({ key }: KeyboardEvent) => {
      if (key !== "Tab") return;
      isTab = true;
      // Firefox says only after the blur where the focus went. A press of the pointer comes later.
      setTimeout(() => {
        look();
        isTab = false;
      }, 50);
    };
    view?.addEventListener("keydown", press, true);
    view?.addEventListener("blur", look);
    view?.addEventListener("focus", look);
    return () => {
      view?.removeEventListener("keydown", press, true);
      view?.removeEventListener("blur", look);
      view?.removeEventListener("focus", look);
    };
  }, []);

  useEffect(() => {
    if (!hasLoaded) return;
    if (!isOurs) {
      hear(runKey, { kind: "ready" });
      return;
    }
    const timer = setTimeout(() => hear(runKey, "silent"), SILENCE);
    return () => clearTimeout(timer);
  }, [hasLoaded, isOurs, runKey, hear]);

  const width = device === "full" || !stage?.width ? undefined : widths[device];
  const scale = width && stage ? Math.min(1, Math.max(0.1, (stage.width - 2 * EDGE) / width)) : 1;
  const height = stage && Math.max(0, stage.height - 2 * EDGE);
  return (
    <div
      data-slot="sandbox-preview-page"
      className={cn(
        "absolute overflow-hidden bg-white",
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] data-focus-within:after:ring-(length:--glowyx-ring-width,3px) data-focus-within:after:ring-ring data-focus-within:after:ring-inset forced-colors:data-focus-within:after:outline-2 forced-colors:data-focus-within:after:-outline-offset-2",
        width ? "rounded-lg shadow-sm outline outline-border" : "inset-0",
      )}
      // Measured from the left, whichever way the text runs.
      style={
        width && stage
          ? { width: width * scale, height, top: EDGE, left: (stage.width - width * scale) / 2 }
          : undefined
      }
    >
      <iframe
        ref={element}
        data-slot="sandbox-preview-iframe"
        title={title}
        sandbox={frame?.sandbox}
        srcDoc={frame?.srcDoc}
        src={frame?.src}
        referrerPolicy="no-referrer"
        onLoad={() => setHasLoaded(true)}
        className="block size-full border-0 [color-scheme:light]"
        style={
          width && height
            ? {
                width,
                height: height / scale,
                transform: `scale(${scale})`,
                transformOrigin: "0 0",
              }
            : undefined
        }
      />
    </div>
  );
}

export type SandboxPreviewFrameProps = Omit<PartProps<"div">, "children">;

/** The page in its frame, or a button that starts it. It grows with the preview's height. */
export const SandboxPreviewFrame = forwardRef<HTMLElement, SandboxPreviewFrameProps>(
  function SandboxPreviewFrame(props, ref) {
    const { variant, device, labels, state, isOn, frame, start, runKey } =
      usePreview("SandboxPreviewFrame");
    const stage = useRef<HTMLDivElement>(null);
    const end = useRef<HTMLSpanElement>(null);
    const size = useElementSize(stage);
    return usePart(
      "div",
      "sandbox-preview-frame",
      cn(
        "relative isolate min-h-32 flex-1 basis-80 overflow-hidden",
        variant === "plain" && "rounded-lg border border-border",
      ),
      {
        ...props,
        children: (
          <>
            {isOn && (
              <button
                type="button"
                data-slot="sandbox-preview-skip"
                onClick={() => end.current?.focus()}
                className="absolute start-2 top-2 z-20 inline-flex min-h-8 cursor-(--glowyx-cursor-action,pointer) items-center rounded-md border border-border bg-background px-3 font-medium text-foreground text-sm shadow-sm ring-(length:--glowyx-ring-width,3px) ring-ring focus-visible:outline-hidden not-focus:sr-only"
              >
                {labels.skip}
              </button>
            )}
            <div
              ref={stage}
              data-slot="sandbox-preview-stage"
              className={cn(
                "absolute inset-0",
                isOn &&
                  device !== "full" &&
                  "bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[16px_16px]",
              )}
            >
              {isOn && <Page key={runKey} stage={size} />}
            </div>
            {state === "idle" && (
              <div
                data-slot="sandbox-preview-idle"
                className="absolute inset-0 flex items-center justify-center p-4"
              >
                <Button variant="outline" disabled={!frame} onClick={start}>
                  <PlayIcon data-slot="sandbox-preview-icon" aria-hidden />
                  {labels.run}
                </Button>
              </div>
            )}
            {state === "loading" && (
              <div
                data-slot="sandbox-preview-loading"
                className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-background text-muted-foreground"
              >
                <Spinner />
              </div>
            )}
            {isOn && (
              <span ref={end} data-slot="sandbox-preview-end" tabIndex={-1} className="sr-only">
                {labels.end}
              </span>
            )}
          </>
        ),
      },
      ref,
    );
  },
);

const marks: Partial<Record<SandboxPageLine["level"], string>> = {
  error: "border-destructive",
  warn: "border-warning",
  blocked: "border-warning",
};

export type SandboxPreviewConsoleProps = Omit<CollapsibleProps, "children">;

/** What the page has written to its console and what went wrong, in the last 200 lines. */
export const SandboxPreviewConsole = forwardRef<HTMLDivElement, SandboxPreviewConsoleProps>(
  function SandboxPreviewConsole({ className, ...props }, ref) {
    const { variant, labels, lines, errors } = usePreview("SandboxPreviewConsole");
    return (
      <Collapsible
        ref={ref}
        {...props}
        data-slot="sandbox-preview-console"
        className={mergeClassName(
          cn(
            "min-w-0 shrink-0 overflow-hidden",
            variant === "framed" ? "border-border border-t" : "rounded-lg border border-border",
          ),
          className,
        )}
      >
        <CollapsibleTrigger className="group/console flex min-h-10 w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-2 px-3 text-start font-medium text-sm hover:bg-muted focus-visible:ring-inset forced-colors:focus-visible:-outline-offset-2">
          <span data-slot="sandbox-preview-console-name">{labels.console}</span>{" "}
          {errors > 0 && (
            <span data-slot="sandbox-preview-errors" className="text-destructive">
              {labels.errors(errors)}
            </span>
          )}
          <ChevronDownIcon
            data-slot="sandbox-preview-icon"
            aria-hidden
            className="ms-auto size-4 text-muted-foreground transition-transform group-data-panel-open/console:rotate-180 motion-reduce:transition-none"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Lines lines={lines} labels={labels} />
        </CollapsibleContent>
      </Collapsible>
    );
  },
);

function Lines({ lines, labels }: Pick<Preview, "lines" | "labels">) {
  const list = useRef<HTMLUListElement>(null);
  const isAtEnd = useRef(true);
  // Follows the newest, unless somebody has scrolled up to read.
  useIsomorphicLayoutEffect(() => {
    if (list.current && isAtEnd.current) list.current.scrollTop = list.current.scrollHeight;
  }, [lines]);
  if (lines.length === 0) {
    return (
      <p
        data-slot="sandbox-preview-empty"
        className="m-0 border-border border-t px-3 py-2 text-muted-foreground"
      >
        {labels.empty}
      </p>
    );
  }
  return (
    <ul
      ref={list}
      data-slot="sandbox-preview-lines"
      aria-label={labels.console}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, and a keyboard has to get there
      tabIndex={0}
      onScroll={({ currentTarget: { scrollTop, scrollHeight, clientHeight } }) => {
        isAtEnd.current = scrollHeight - scrollTop - clientHeight < 8;
      }}
      className="relative m-0 max-h-48 list-none overflow-y-auto border-border border-t p-0 font-mono text-[0.8125rem]/5 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset forced-colors:focus-visible:-outline-offset-2"
    >
      {lines.map(({ level, text, line, column }, index) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: lines have nothing else, and hold no state
          key={index}
          data-slot="sandbox-preview-line"
          data-level={level}
          className={cn(
            "flex min-w-0 gap-3 border-s-2 px-3 py-1",
            marks[level] ?? "border-transparent forced-colors:border-[Canvas]",
          )}
        >
          <span
            data-slot="sandbox-preview-text"
            dir="auto"
            className="wrap-anywhere min-w-0 flex-1 whitespace-pre-wrap"
          >
            {(level === "error" || level === "warn") && (
              <span data-slot="sandbox-preview-level" className="sr-only">
                {`${level === "error" ? labels.error : labels.warning}: `}
              </span>
            )}
            {level === "blocked" ? labels.blocked(text) : text}
          </span>
          {line !== undefined && (
            <span
              data-slot="sandbox-preview-place"
              className="shrink-0 text-muted-foreground tabular-nums"
            >
              {column === undefined ? line : `${line}:${column}`}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
