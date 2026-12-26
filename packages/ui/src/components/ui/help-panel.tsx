"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import type { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { cn } from "cn";
import { ArrowLeftIcon, CircleHelpIcon, XIcon } from "lucide-react";
import {
  createContext,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverlayBody } from "../../hooks/use-overlay-body.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { overlayFrameClasses } from "../../lib/overlay-frame.js";
import { Alert, AlertDescription } from "./alert.js";
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetContent,
  type BottomSheetContentProps,
} from "./bottom-sheet.js";
import { Button } from "./button.js";
import { Drawer, DrawerContent, type DrawerContentProps } from "./drawer.js";
import { Link } from "./link.js";
import { SkeletonText } from "./skeleton-layouts.js";

/** One subject of the help. */
export interface HelpTopic {
  title: string;
  /** Paragraphs, lists, headings from `h3` on and pictures. A HelpLink in it leads to another topic. */
  content: ReactNode;
  /** Links under it, such as to the long article. */
  more?: readonly { label: string; href: string }[] | undefined;
}

export interface HelpPanelLabels {
  /** The name of a HelpLink that is an icon. Default: `"Help: tax number"`, or `"Help"` without a subject. */
  help: (subject: string | undefined) => string;
  /** Added for screen readers to a HelpLink with a text, which may say no more than "Learn more". Default: `": tax number"`. */
  about: (subject: string) => string;
  /** The arrow to the topic before. Default `"Back"`. */
  back: string;
  /** Default `"Close help"`. */
  close: string;
  /** Stands for the title until the topic is there. Default `"Loading…"`. */
  loading: string;
  /** Default `"This help couldn't be loaded."`. */
  failed: string;
  /** Default `"Try again"`. */
  retry: string;
  /** The title when there is no such topic. Default `"Help"`. */
  missingTitle: string;
  /** Default `"There is no help on this yet."`. */
  missing: string;
  /** Names the links under a topic. Default `"More on this"`. */
  more: string;
  /** The link to `helpHref`. Default `"All help"`. */
  all: string;
}

export interface HelpPanelProviderProps {
  /** The topics by their id. */
  topics?: Readonly<Record<string, HelpTopic>> | undefined;
  /**
   * Fetches a topic that isn't in `topics`, once for each visit. Return nothing for an id that doesn't
   * exist. The signal is aborted when somebody goes on to another topic.
   */
  load?:
    | ((id: string, context: { signal: AbortSignal }) => Promise<HelpTopic | null | undefined>)
    | undefined;
  /** The id of the topic that is open, `null` when the panel is closed. Use with `onTopicChange` to control it. */
  topic?: string | null | undefined;
  /** The topic that is open at first, and on another `page` if the panel is open then. Default `null`. */
  defaultTopic?: string | null | undefined;
  /** Called with the id of another topic, and with `null` when the panel closes. */
  onTopicChange?: ((topic: string | null) => void) | undefined;
  /** The id that a HelpLink without a `topic` opens, and that stands in for an unknown one. */
  home?: string | undefined;
  /**
   * The address of the page, from your router. When it changes, an open panel goes to `defaultTopic` or
   * `home`, and closes when there is neither.
   */
  page?: string | undefined;
  /** The address of the whole help. A link to it stands under every topic, and beside what failed. */
  helpHref?: string | undefined;
  /** The words that the panel writes itself. */
  labels?: Partial<HelpPanelLabels> | undefined;
  children?: ReactNode | undefined;
}

export interface UseHelpPanelReturn {
  /** The id of the topic that is open, or `null`. */
  topic: string | null;
  /**
   * Opens a topic, or `home`. The focus goes to its title: with `focus: false` it stays, for a panel that
   * opens by itself. On a phone the sheet takes it all the same.
   */
  open: (id?: string, options?: { focus?: boolean | undefined }) => void;
  /** Closes the panel. A focus in it goes back to where it was. */
  close: () => void;
  /** Goes back to the topic before, if the last one was opened by a link in the panel. */
  back: () => void;
  /** Whether there is one. */
  canGoBack: boolean;
}

const defaultLabels: HelpPanelLabels = {
  help: (subject) => (subject ? `Help: ${subject}` : "Help"),
  about: (subject) => `: ${subject}`,
  back: "Back",
  close: "Close help",
  loading: "Loading…",
  failed: "This help couldn't be loaded.",
  retry: "Try again",
  missingTitle: "Help",
  missing: "There is no help on this yet.",
  more: "More on this",
  all: "All help",
};

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();
function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

type Shown =
  | { state: "ready"; topic: HelpTopic }
  | { state: "loading" }
  | { state: "error" }
  | { state: "missing" };

/** A topic one can go back to, and how far down it was read. */
interface Step {
  id: string;
  scroll: number;
}

interface HelpValue {
  topic: string | null;
  /** The topic that is drawn, also while the panel goes away. */
  last: string | null;
  shown: Shown;
  canGoBack: boolean;
  open: (id: string | undefined, from: "page" | "panel", focus: boolean) => void;
  close: () => void;
  back: () => void;
  retry: () => void;
  titleOf: (id: string | undefined) => string | undefined;
  labels: HelpPanelLabels;
  helpHref: string | undefined;
  panelId: string;
  titleId: string;
  panel: { current: HTMLElement | null };
  title: { current: HTMLElement | null };
  body: { current: HTMLElement | null };
  /** What had the focus before the panel, if that is to have it again. */
  returnTo: { current: HTMLElement | null };
  /** Called once a topic is drawn: goes to where it was read, and gives its title the focus if it is due. */
  arrive: () => void;
  /** Called as the panel is taken away, which may be to stand in another frame. */
  leave: () => void;
}
const HelpContext = createContext<HelpValue | null>(null);

function useHelp(who: string): HelpValue {
  const value = useContext(HelpContext);
  if (!value) throw new Error(`Glowyx UI: ${who} needs a HelpPanelProvider around it.`);
  return value;
}

/** What stands in the panel: its links lead on, and those of the page begin anew. */
const InPanelContext = createContext(false);

const activeIn = (element: Element | null) =>
  (element?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement ?? null;

/** Holds the topics and says which one is open. It stands around the page and the panel, and draws nothing. */
export function HelpPanelProvider({
  topics,
  load,
  topic: topicProp,
  defaultTopic = null,
  onTopicChange,
  home,
  page,
  helpHref,
  labels,
  children,
}: HelpPanelProviderProps) {
  const [topic, setTopic] = useControllableState<string | null>({
    value: topicProp,
    defaultValue: defaultTopic,
    onValueChange: onTopicChange,
    name: "topic",
  });
  const [last, setLast] = useState(topic);
  if (topic !== null && topic !== last) setLast(topic);

  /** What `load` has given. `null`: there is no such topic. */
  const [loaded, setLoaded] = useState<Readonly<Record<string, HelpTopic | "failed" | null>>>({});
  /** The way that led to `at`. An owner who shows another topic starts anew. */
  const [trail, setTrail] = useState<{ at: string | null; steps: readonly Step[] }>({
    at: null,
    steps: [],
  });

  const find = (id: string): HelpTopic | "failed" | null | undefined =>
    topics && Object.hasOwn(topics, id) ? topics[id] : load ? loaded[id] : null;
  const asked = last === null ? null : find(last);
  // An unknown one gives way to the home topic.
  const id = asked === null && last !== null && home !== undefined ? home : last;
  const found = id === null ? null : find(id);
  let shown: Shown = { state: "missing" };
  if (found === undefined) shown = { state: "loading" };
  else if (found === "failed") shown = { state: "error" };
  else if (found) shown = { state: "ready", topic: found };

  useEffect(() => {
    if (topic !== null && asked === null) warn(`the help has no topic "${topic}".`);
  }, [topic, asked]);

  const due = topic !== null && found === undefined ? id : null;
  const fetchTopic = useStableCallback((id: string, signal: AbortSignal) => load?.(id, { signal }));
  useEffect(() => {
    if (due === null) return;
    const controller = new AbortController();
    const { signal } = controller;
    const keep = (result: HelpTopic | "failed" | null) => {
      if (!signal.aborted) setLoaded((all) => ({ ...all, [due]: result }));
    };
    // In a promise of its own, since it may also throw at once.
    Promise.resolve()
      .then(() => fetchTopic(due, signal))
      .then(
        (result) => keep(result ?? null),
        () => keep("failed"),
      );
    return () => controller.abort();
  }, [due, fetchTopic]);

  const panel = useRef<HTMLElement | null>(null);
  const title = useRef<HTMLElement | null>(null);
  const body = useRef<HTMLElement | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const arrival = useRef({ focus: false, scroll: 0 });

  const go = (next: string, steps: readonly Step[], focus: boolean, scroll: number) => {
    arrival.current = { focus, scroll };
    setTrail({ at: next, steps });
    if (next !== topic) setTopic(next);
    else if (focus) title.current?.focus();
  };
  const steps = trail.at === last ? trail.steps : [];

  const open = useStableCallback(
    (id: string | undefined, from: "page" | "panel", focus: boolean) => {
      const next = id ?? home;
      if (next === undefined) {
        warn("a HelpLink without a topic needs a `home` on the HelpPanelProvider.");
        return;
      }
      if (from === "panel" && topic !== null) {
        const here = { id: topic, scroll: body.current?.scrollTop ?? 0 };
        go(next, next === topic ? steps : [...steps, here], focus, 0);
        return;
      }
      const active = document.activeElement;
      if (active instanceof HTMLElement && !panel.current?.contains(active)) {
        returnTo.current = active;
      }
      go(next, [], focus, 0);
    },
  );
  const back = useStableCallback(() => {
    const before = steps.at(-1);
    if (before) go(before.id, steps.slice(0, -1), true, before.scroll);
  });
  const close = useStableCallback(() => {
    if (topic === null) return;
    const active = activeIn(panel.current);
    const isInside = active !== null && panel.current?.contains(active);
    // Somebody who types in the page beside it goes on typing.
    if (!isInside && active !== returnTo.current) returnTo.current = null;
    setTopic(null);
    // Behind a modal sheet it can't have the focus yet: the sheet gives it back itself.
    if (isInside) returnTo.current?.focus();
  });

  const movePage = useStableCallback(() => {
    if (topic === null) return;
    arrival.current = { focus: false, scroll: 0 };
    setTrail({ at: null, steps: [] });
    setTopic(defaultTopic ?? home ?? null);
  });
  const seenPage = useRef(page);
  useEffect(() => {
    if (seenPage.current === page) return;
    seenPage.current = page;
    movePage();
  }, [page, movePage]);

  const arrive = useCallback(() => {
    const { focus, scroll } = arrival.current;
    if (body.current) body.current.scrollTop = scroll;
    if (focus) title.current?.focus({ preventScroll: true });
    arrival.current = { focus: false, scroll: 0 };
  }, []);

  const leave = useCallback(() => {
    if (!panel.current?.contains(activeIn(panel.current))) return;
    arrival.current = { focus: true, scroll: body.current?.scrollTop ?? 0 };
  }, []);

  const baseId = useId();
  const value: HelpValue = {
    topic,
    last,
    shown,
    canGoBack: steps.length > 0,
    open,
    close,
    back,
    retry: () => {
      if (id === null) return;
      // The button goes away.
      title.current?.focus();
      setLoaded((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)));
    },
    titleOf: (id = home) => {
      const known = id === undefined ? undefined : find(id);
      return known && known !== "failed" ? known.title : undefined;
    },
    labels: { ...defaultLabels, ...labels },
    helpHref,
    panelId: `${baseId}-panel`,
    titleId: `${baseId}-title`,
    panel,
    title,
    body,
    returnTo,
    arrive,
    leave,
  };
  return <HelpContext.Provider value={value}>{children}</HelpContext.Provider>;
}

/** Opens and closes the help from code. In the panel itself, `open` leads on and leaves a way back. */
export function useHelpPanel(): UseHelpPanelReturn {
  const { topic, open, close, back, canGoBack } = useHelp("useHelpPanel");
  const from = useContext(InPanelContext) ? "panel" : "page";
  return useMemo(
    () => ({
      topic,
      open: (id, { focus = true } = {}) => open(id, from, focus),
      close,
      back,
      canGoBack,
    }),
    [topic, open, close, back, canGoBack, from],
  );
}

export interface HelpLinkOwnProps {
  /** The id of the topic. Default: the provider's `home`. */
  topic?: string | undefined;
  /**
   * The subject, which names the icon and is added to a text such as "Learn more" for screen readers.
   * Default: the title of the topic, when that is known.
   */
  label?: string | undefined;
  /** The text of the link. Without it, a question mark in a ring. */
  children?: ReactNode | undefined;
}

export type HelpLinkProps = HelpLinkOwnProps & Omit<PartProps<"button">, keyof HelpLinkOwnProps>;

const focusRing =
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring transition-colors duration-150 motion-reduce:transition-none";

/**
 * Opens the panel at a topic, and closes it when that topic is open. A text among other words, or an
 * icon beside a label. Give it another look with `render`, such as a Button.
 */
export const HelpLink = forwardRef<HTMLElement, HelpLinkProps>(function HelpLink(
  { topic: id, label, children, onClick, ...props },
  ref,
) {
  const help = useHelp("HelpLink");
  const inPanel = useContext(InPanelContext);
  const subject = label ?? help.titleOf(id);
  const isOpen = help.topic !== null && (id === undefined || help.topic === id) && !inPanel;
  const isIcon = children === undefined || children === null;
  const saysIt =
    typeof children === "string" &&
    subject !== undefined &&
    children.toLowerCase().includes(subject.toLowerCase());

  return usePart(
    "button",
    "help-link",
    props.render
      ? ""
      : isIcon
        ? cn(
            "inline-flex size-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full text-muted-foreground hover:text-foreground data-open:text-primary [&>svg]:size-4",
            focusRing,
          )
        : cn(
            "relative inline min-h-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm text-start text-primary underline decoration-current/75 underline-offset-4 hover:decoration-2 hover:decoration-current",
            focusRing,
          ),
    {
      ...props,
      children: isIcon ? (
        <CircleHelpIcon aria-hidden="true" />
      ) : (
        <>
          {children}
          {subject && !saysIt && (
            <span data-slot="help-link-subject" className="sr-only">
              {help.labels.about(subject)}
            </span>
          )}
        </>
      ),
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (isOpen) {
          help.close();
          return;
        }
        // Safari gives a pressed button no focus, and then there is nothing to go back to.
        if (!inPanel) event.currentTarget.focus({ preventScroll: true });
        help.open(id, inPanel ? "panel" : "page", true);
      },
    },
    ref,
    {
      type: "button",
      "aria-label": isIcon ? help.labels.help(subject) : undefined,
      // A link from one topic to the next opens nothing that isn't open.
      "aria-expanded": inPanel ? undefined : isOpen,
      "aria-controls": isOpen ? help.panelId : undefined,
      "data-open": isOpen ? "" : undefined,
    },
  );
});

/**
 * Text as it comes, with or without Tailwind's reset. What stands in `:where()` loses to any class of the
 * caller's. A gap weighs as much as a tag, or `:not(br)` for all of them: a reset for every element weighs
 * nothing, and would take it away in a page without Tailwind.
 */
const prose = [
  "text-foreground text-sm leading-6 wrap-break-word",
  "[&>:first-child]:mt-0 [&>:last-child]:mb-0",
  "[:where(&)>:not(br):where(:not(:first-child))]:mt-3",
  "[:where(&)>:is(h3,h4):not(br):where(:not(:first-child))]:mt-5 [:where(&)>:is(h3,h4)+:is(p,ul,ol,dl,pre,table,figure)]:mt-1",
  "[:where(&)>:where(h3,h4)]:font-semibold",
  "[:where(&)>:is(ul,ol)]:ps-5 [:where(&)>:where(ul)]:list-disc [:where(&)>:where(ol)]:list-decimal [:where(&)>:where(ul,ol)>li:where(:not(:first-child))]:mt-1",
  "[:where(&)_:where(img,video)]:h-auto [:where(&)_:where(img,video)]:max-w-full [:where(&)_:where(img,video)]:rounded-md",
  // A panel is narrow, and a box that scrolls sideways can't be read with the keyboard everywhere.
  "[:where(&)_:where(pre)]:whitespace-pre-wrap",
].join(" ");

const PlainBody = forwardRef<HTMLElement, PartProps<"div">>(function PlainBody(props, given) {
  const { titleId } = useHelp("HelpPanelContent");
  const { ref, bodyProps } = useOverlayBody<HTMLElement>({ labelledBy: titleId });
  return usePart(
    "div",
    "help-panel-body",
    overlayFrameClasses.body,
    props,
    useMergedRefs(ref as RefObject<HTMLElement>, given),
    { ...bodyProps },
  );
});

/** Who draws the frame: a sheet has a body of its own that drags with it. */
const FrameContext = createContext<"none" | "drawer" | "sheet">("none");

export interface HelpPanelContentOwnProps {
  /** The level of the topic's title. Default `2`. */
  headingLevel?: 2 | 3 | 4 | undefined;
}

export type HelpPanelContentProps = HelpPanelContentOwnProps & Omit<PartProps<"div">, "children">;

/**
 * The open topic: a head with the way back, its title and a cross, then its text and links. HelpPanel
 * draws it by itself. Use it alone to show the help in a place of your own, such as a sidebar: it draws
 * nothing while no topic is open.
 */
export const HelpPanelContent = forwardRef<HTMLElement, HelpPanelContentProps>(
  function HelpPanelContent({ headingLevel = 2, onKeyDown, onFocus, ...props }, forwardedRef) {
    const help = useHelp("HelpPanelContent");
    const { topic, last, shown, labels, helpHref, arrive, leave, title, body, returnTo } = help;
    const frame = useContext(FrameContext);
    const { announce, region } = useAnnounce();
    const ref = useMergedRefs<HTMLElement>(help.panel, forwardedRef);
    // A drawer and a sheet keep it while they go away.
    const isDrawn = topic !== null || (frame !== "none" && last !== null);

    useIsomorphicLayoutEffect(() => {
      if (topic !== null) arrive();
    }, [topic, arrive]);
    useIsomorphicLayoutEffect(() => leave, [leave]);

    const name = {
      ready: shown.state === "ready" ? shown.topic.title : "",
      loading: labels.loading,
      error: labels.missingTitle,
      missing: labels.missingTitle,
    }[shown.state];
    // Whoever waits hears that it is there. The first title is read as it gets the focus.
    const waited = useRef(false);
    useEffect(() => {
      if (waited.current && shown.state === "ready") announce(name);
      waited.current = shown.state === "loading";
    }, [shown.state, name, announce]);

    const Heading = `h${headingLevel}` as const;
    const Body = frame === "sheet" ? BottomSheetBody : PlainBody;
    const more = shown.state === "ready" ? (shown.topic.more ?? []) : [];
    const content = usePart(
      "div",
      "help-panel-content",
      "flex min-h-0 min-w-0 flex-1 flex-col",
      {
        ...props,
        onFocus: (event: FocusEvent<HTMLDivElement>) => {
          onFocus?.(event);
          const from = event.relatedTarget;
          // Its owner has opened it, and nobody knows of a link.
          if (from instanceof HTMLElement && !event.currentTarget.contains(from)) {
            returnTo.current ??= from;
          }
        },
        onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          // A drawer and a sheet do it themselves.
          if (event.key !== "Escape" || event.defaultPrevented || frame !== "none") return;
          event.stopPropagation();
          help.close();
        },
        children: (
          <>
            <div
              data-slot="help-panel-header"
              className="flex shrink-0 items-start gap-1 px-4 pt-3 pb-2 sm:px-6 in-data-[slot=bottom-sheet-content]:pt-0"
            >
              {help.canGoBack && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={labels.back}
                  onClick={help.back}
                  className="-ms-2 text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeftIcon
                    aria-hidden="true"
                    data-slot="help-panel-back-icon"
                    className="rtl:rotate-180"
                  />
                </Button>
              )}
              <Heading
                ref={title as RefObject<HTMLHeadingElement>}
                id={help.titleId}
                tabIndex={-1}
                data-slot="help-panel-title"
                className="min-w-0 flex-1 rounded-sm py-1 font-semibold text-base text-foreground leading-6 wrap-anywhere focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
              >
                {name}
              </Heading>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={labels.close}
                onClick={help.close}
                className="-me-2 text-muted-foreground hover:text-foreground"
              >
                <XIcon aria-hidden="true" />
              </Button>
            </div>
            <Body ref={body} aria-busy={shown.state === "loading" || undefined}>
              {shown.state === "ready" && (
                <div data-slot="help-panel-text" className={prose}>
                  {shown.topic.content}
                </div>
              )}
              {shown.state === "loading" && <SkeletonText lines={6} size="sm" />}
              {shown.state === "missing" && (
                <p data-slot="help-panel-missing" className="text-muted-foreground text-sm">
                  {labels.missing}
                </p>
              )}
              {shown.state === "error" && (
                <Alert variant="error" size="sm">
                  <AlertDescription>
                    <p>{labels.failed}</p>
                    <Button variant="outline" size="sm" onClick={help.retry} className="mt-2">
                      {labels.retry}
                    </Button>
                  </AlertDescription>
                </Alert>
              )}
              {(more.length > 0 || helpHref) && (
                <nav
                  aria-label={labels.more}
                  data-slot="help-panel-more"
                  className="mt-5 flex flex-col items-start gap-1 border-border border-t pt-3 text-sm *:max-w-full"
                >
                  {more.map(({ label, href }) => (
                    <Link key={href} href={href} variant="quiet" standalone>
                      {label}
                    </Link>
                  ))}
                  {helpHref && (
                    <Link href={helpHref} variant="quiet" tone="muted" standalone>
                      {labels.all}
                    </Link>
                  )}
                </nav>
              )}
            </Body>
            {region}
          </>
        ),
      },
      ref,
      { id: help.panelId, "data-state": shown.state },
    );
    if (!isDrawn) return null;
    return <InPanelContext.Provider value={true}>{content}</InPanelContext.Provider>;
  },
);

/** `container` is the element a drawer or a sheet is rendered into. Default: the body. */
export interface HelpPanelOwnProps extends Pick<BaseDrawer.Portal.Props, "container"> {
  /**
   * `beside` takes room next to the page, `over` is a drawer that leaves the page in use, and on a phone
   * a sheet. `auto` is `beside` while the element around the panel is 60rem wide or more. Default `"auto"`.
   */
  mode?: "auto" | "beside" | "over" | undefined;
  /** 20 or 24rem wide. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The side it stands on, in the reading direction. Default `"end"`. */
  side?: "start" | "end" | undefined;
  /** Default: a HelpPanelContent. */
  children?: ReactNode | undefined;
}

export type HelpPanelProps = HelpPanelOwnProps &
  Omit<PartProps<"aside">, keyof HelpPanelOwnProps | "render">;

const PHONE = "(max-width: 39.99rem)";
/** In rem, so that large text gives the page its room back. */
const WIDE = 60;
const heights = [2 / 3, 1];

/** Next to the page. It stays in view while the page scrolls, and no higher than what is around it. */
const besideClasses = {
  root: "flex max-w-full shrink-0 flex-col border-border bg-card text-card-foreground starting:opacity-0 transition-opacity duration-150 motion-reduce:transition-none",
  start: "order-first border-e",
  end: "border-s",
  sm: "w-(--glowyx-help-panel-width,--spacing(80))",
  md: "w-(--glowyx-help-panel-width,--spacing(96))",
  inner:
    "sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] flex max-h-[calc(100dvh-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-inset-bottom,0px))] min-h-0 flex-col",
};

const rootSize = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

/**
 * The panel. Put it after the page's content in a row, `<div className="flex">`, where it takes its room
 * from. It draws nothing while no topic is open.
 */
export const HelpPanel = forwardRef<HTMLElement, HelpPanelProps>(function HelpPanel(
  {
    mode = "auto",
    size = "md",
    side = "end",
    container,
    className,
    children = <HelpPanelContent />,
    ...props
  },
  ref,
) {
  const { topic, titleId, title, close, returnTo } = useHelp("HelpPanel");
  const isPhone = useMediaQuery(PHONE);
  const isRtl = useDirection() === "rtl";
  const box = useRef<Element | null>(null);
  const room = useElementSize(box)?.width;
  const isOpen = topic !== null;

  // Not measured yet, on a server: it stands beside the page, and CSS hides it on a narrow screen.
  const isMeasured = room !== undefined;
  const isBeside =
    mode === "beside" ||
    (mode === "auto" && (!isMeasured || (!isPhone && room >= WIDE * rootSize())));

  const over = {
    "aria-labelledby": titleId,
    // Set to null by `close` when the focus was in the page.
    finalFocus: () => returnTo.current ?? false,
    container,
    className,
    ...props,
  } as Omit<DrawerContentProps & BottomSheetContentProps, "ref">;
  const onOpenChange = (next: boolean) => {
    if (!next) close();
  };

  return (
    <>
      <span
        hidden
        data-slot="help-panel-place"
        ref={(place) => {
          box.current = place?.parentElement ?? null;
        }}
      />
      {isBeside
        ? isOpen && (
            <aside
              ref={ref}
              data-slot="help-panel"
              data-mode="beside"
              data-size={size}
              aria-labelledby={titleId}
              {...props}
              className={cn(
                besideClasses.root,
                besideClasses[side],
                besideClasses[size],
                mode === "auto" && !isMeasured && "max-lg:hidden",
                className,
              )}
            >
              <div data-slot="help-panel-inner" className={besideClasses.inner}>
                {children}
              </div>
            </aside>
          )
        : null}
      {!isBeside && !isPhone && (
        <Drawer
          open={isOpen}
          onOpenChange={onOpenChange}
          modal={false}
          disablePointerDismissal
          side={(side === "end") !== isRtl ? "right" : "left"}
        >
          <DrawerContent
            ref={ref as RefObject<HTMLDivElement>}
            size={size}
            scroll="body"
            backdrop="none"
            showCloseButton={false}
            // The content does it, since a drawer that opens by itself leaves the focus where it is.
            initialFocus={false}
            {...over}
          >
            <FrameContext.Provider value="drawer">{children}</FrameContext.Provider>
          </DrawerContent>
        </Drawer>
      )}
      {!isBeside && isPhone && (
        <BottomSheet open={isOpen} onOpenChange={onOpenChange} snapPoints={heights}>
          <BottomSheetContent
            ref={ref as RefObject<HTMLDivElement>}
            initialFocus={title as RefObject<HTMLElement>}
            {...over}
          >
            <FrameContext.Provider value="sheet">{children}</FrameContext.Provider>
          </BottomSheetContent>
        </BottomSheet>
      )}
    </>
  );
});
