"use client";

import { cn } from "cn";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  DownloadIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  FileWarningIcon,
  LockIcon,
  MaximizeIcon,
  MinimizeIcon,
  MinusIcon,
  PlusIcon,
  PrinterIcon,
  RotateCwIcon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type UseFullscreenReturn, useFullscreen } from "../../hooks/use-fullscreen.js";
import { useImageStatus } from "../../hooks/use-image-status.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { buttonVariants } from "../../lib/button-variants.js";
import {
  type DocumentLayout,
  type DocumentPlace,
  type DocumentZoom,
  LEAST_ZOOM,
  layOutPages,
  MOST_ZOOM,
  mainRow,
  nextZoom,
  PAGE_GAP,
  PAGE_ROOM,
  pageRows,
  pageScaleCss,
  placeAt,
  rowsInView,
  scrollFor,
  turnedPage,
  turnedPlace,
} from "../../lib/document-viewer-layout.js";
import { observeSize } from "../../lib/observe-size.js";
import type {
  DocumentFailure,
  DocumentOutlineEntry,
  DocumentPageInfo,
  DocumentSource,
  DocumentText,
} from "../../lib/pdf-source.js";
import { runsScript } from "../../lib/script-address.js";
import { Button, type ButtonProps } from "./button.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "./menu.js";
import { Spinner } from "./spinner.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

/** A page that is a picture. */
export interface DocumentPicture {
  src: string;
  /** The page's size at 100%, in px. */
  width: number;
  height: number;
  /** What the picture shows, for whoever can't see it. Not needed with a `text`. */
  alt?: string | undefined;
  /** The words of the page: all of them for screen readers, or each with its place, to be selected too. */
  text?: string | readonly DocumentText[] | undefined;
}

export type DocumentRotation = 0 | 90 | 180 | 270;
export type DocumentViewerTool = "page" | "zoom" | "rotate" | "download" | "print" | "fullscreen";

/** A passage to mark, in px of its page at 100%. */
export interface DocumentHighlight {
  /** Counted from 1. */
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** The one that somebody is at. */
  current?: boolean | undefined;
}

/** Every word the viewer writes or says. */
export interface DocumentViewerLabels {
  /** The viewer's name when neither a `label` nor the file has one. Default "Document". */
  document: string;
  /** The name of the box that scrolls. Default "Pages". */
  pages: string;
  /** The name of a page, and what is said once one has gone to it: "Page 3 of 12". */
  page: (page: number, count: number) => string;
  /** The name of the buttons as a group. Default "Tools". */
  toolbar: string;
  /** The name of the field for a page's number, and what stands behind it: "of 12". */
  pageNumber: string;
  pageCount: (count: number) => string;
  previousPage: string;
  nextPage: string;
  zoomIn: string;
  zoomOut: string;
  /** The name of the menu with the sizes, from "125%". Default "Zoom: 125%". */
  zoom: (value: string) => string;
  /** Default "Fit width" and "Whole page". */
  zoomWidth: string;
  zoomPage: string;
  rotate: string;
  download: string;
  /** Default "Print from a new tab", since the file itself is opened for it. */
  print: string;
  enterFullscreen: string;
  exitFullscreen: string;
  /** The menu that holds the tools in a narrow frame. Default "More tools". */
  more: string;
  loading: string;
  /** Default "Open the file". */
  open: string;
  retry: string;
  /** Default "This document has no pages." */
  empty: string;
  /** A sentence for each reason why a document can't be shown. */
  broken: string;
  notFound: string;
  crossOrigin: string;
  /** Above the field for the password, its name, its button, and what a wrong one gets. */
  password: string;
  passwordField: string;
  passwordOpen: string;
  passwordWrong: string;
  /** Said of a page without words. Default "This page is a picture without text." */
  noText: string;
  /** In place of a page that can't be drawn. */
  pageError: string;
}

const english: DocumentViewerLabels = {
  document: "Document",
  pages: "Pages",
  page: (page, count) => `Page ${page} of ${count}`,
  toolbar: "Tools",
  pageNumber: "Page",
  pageCount: (count) => `of ${count}`,
  previousPage: "Previous page",
  nextPage: "Next page",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  zoom: (value) => `Zoom: ${value}`,
  zoomWidth: "Fit width",
  zoomPage: "Whole page",
  rotate: "Turn right",
  download: "Download",
  print: "Print from a new tab",
  enterFullscreen: "Full screen",
  exitFullscreen: "Leave full screen",
  more: "More tools",
  loading: "Loading the document",
  open: "Open the file",
  retry: "Try again",
  empty: "This document has no pages.",
  broken: "This document is damaged and can’t be shown here.",
  notFound: "This document wasn’t found, or the connection was lost.",
  crossOrigin: "This document is on another site, which doesn’t let it be shown here.",
  password: "This document is protected by a password.",
  passwordField: "Password",
  passwordOpen: "Open",
  passwordWrong: "That password isn’t right. Try again.",
  noText: "This page is a picture without text.",
  pageError: "This page can’t be shown.",
};

interface DocumentViewerBaseProps {
  /** The page one is on, counted from 1. A number beyond the last page is the last one. */
  page?: number | undefined;
  /** Default `1`. */
  defaultPage?: number | undefined;
  /** Called when the page that fills most of the view is another one. */
  onPageChange?: ((page: number) => void) | undefined;
  /** `"width"` fits the widest page, `"page"` shows the largest one whole, and 1 is 100%. */
  zoom?: DocumentZoom | undefined;
  /** Default `"width"`. */
  defaultZoom?: DocumentZoom | undefined;
  onZoomChange?: ((zoom: DocumentZoom) => void) | undefined;
  /**
   * `"scroll"` has all pages below each other, `"single"` one at a time, `"facing"` two side by side as
   * in a book, whose cover stands alone. Default `"scroll"`.
   */
  layout?: "scroll" | "single" | "facing" | undefined;
  /** How far all pages are turned, clockwise. */
  rotation?: DocumentRotation | undefined;
  /** Default `0`. */
  defaultRotation?: DocumentRotation | undefined;
  onRotationChange?: ((rotation: DocumentRotation) => void) | undefined;
  /** What the toolbar offers. Default all. What needs the file is left out without a `href`. */
  tools?: readonly DocumentViewerTool[] | undefined;
  /** The file itself: to download, to print, and to open when it can't be shown here. */
  href?: string | undefined;
  /** What a download is called. Default the end of its address. */
  fileName?: string | undefined;
  /** The viewer's name for screen readers. Default the file's own title, or "Document". */
  label?: string | undefined;
  /**
   * Something to lay over a page, such as marks or form fields. It is placed in the page and turns with
   * it. Only pages near the view are drawn, so keep its state outside.
   */
  renderOverlay?:
    | ((page: { page: number; width: number; height: number }) => ReactNode)
    | undefined;
  /** Takes a little light off the paper in dark mode. Default `false`. */
  dimPages?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<DocumentViewerLabels> | undefined;
}

export type DocumentViewerOwnProps = DocumentViewerBaseProps &
  (
    | {
        /**
         * The document: from `createPdfSource`, or anything of yours that can draw a page. Make it once,
         * outside of the component or in `useMemo`: another source is another document.
         */
        source: DocumentSource;
        pages?: undefined | undefined;
      }
    | {
        /** Pictures of the pages, in place of a `source`. */
        pages: readonly DocumentPicture[];
        source?: undefined | undefined;
      }
  );

export type DocumentViewerProps = DocumentViewerOwnProps &
  Omit<PartProps<"section">, keyof DocumentViewerBaseProps | "aria-label">;

export interface UseDocumentViewerReturn {
  /** `"password"` waits for one. */
  status: "loading" | "ready" | "password" | "error";
  /** Why it can't be shown. */
  failure: DocumentFailure | null;
  /** The size of each page at 100%. Empty until the document is there. */
  pages: readonly DocumentPageInfo[];
  /** The page one is on, counted from 1. */
  page: number;
  pageCount: number;
  /** `at` is a place on the page, in px at 100%, to bring into view. */
  goToPage: (page: number, at?: { x: number; y: number }) => void;
  previousPage: () => void;
  nextPage: () => void;
  zoom: DocumentZoom;
  /** How large the pages are now: 1 is 100%. `null` until it has been measured. */
  scale: number | null;
  zoomTo: (zoom: DocumentZoom) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  rotation: DocumentRotation;
  rotateTo: (rotation: number) => void;
  /** What the file calls itself, and its table of contents. */
  title: string | undefined;
  outline: readonly DocumentOutlineEntry[];
  /** To read the words of a page, or to draw a small one. */
  source: DocumentSource | undefined;
  pictures: readonly DocumentPicture[] | undefined;
  /** Passages that are marked on the pages, as a search does it. */
  highlights: readonly DocumentHighlight[];
  setHighlights: (highlights: readonly DocumentHighlight[]) => void;
}

interface Viewer extends UseDocumentViewerReturn {
  labels: DocumentViewerLabels;
  layoutKind: "scroll" | "single" | "facing";
  rows: readonly (readonly number[])[];
  layout: DocumentLayout | null;
  /** The rows to draw. */
  near: readonly [first: number, last: number];
  scaleCss: string;
  scroller: (element: HTMLDivElement | null) => void;
  onScroll: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  /** Whether a password was tried, and whether one is being tried. */
  tried: boolean;
  opening: boolean;
  open: (password?: string) => void;
  tools: readonly DocumentViewerTool[];
  href: string | undefined;
  fileName: string | undefined;
  renderOverlay: DocumentViewerBaseProps["renderOverlay"];
  dimPages: boolean;
  fullscreen: UseFullscreenReturn;
  /** Where popups go in full screen: nothing outside of it is seen. */
  container: RefObject<HTMLElement | null> | undefined;
  region: ReactNode;
}

const ViewerContext = createContext<Viewer | null>(null);

function useViewer(): Viewer {
  const viewer = useContext(ViewerContext);
  if (!viewer) {
    throw new Error("Glowyx UI: useDocumentViewer and the parts of DocumentViewer belong in one.");
  }
  return viewer;
}

const everyTool: readonly DocumentViewerTool[] = [
  "page",
  "zoom",
  "rotate",
  "download",
  "print",
  "fullscreen",
];

/**
 * From the first to the last page. What an empty field gives, NaN, is the first. With a count of 0 the
 * document isn't there yet, and nobody knows how many pages it has.
 */
const hold = (page: number, count: number) =>
  Math.min(Math.max(1, Math.trunc(page) || 1), count || Number.POSITIVE_INFINITY);

/** Pages of the same sizes lie the same, whatever is on them. */
const lieAlike = (some: readonly DocumentPageInfo[], others: readonly DocumentPageInfo[]) =>
  some.length === others.length &&
  some.every(({ width, height }, i) => width === others[i]?.width && height === others[i]?.height);

interface Opened {
  source: DocumentSource;
  pages: readonly DocumentPageInfo[];
  title?: string | undefined;
  outline?: readonly DocumentOutlineEntry[] | undefined;
}

interface Attempt {
  source: DocumentSource | undefined;
  password?: string | undefined;
}

/** Loads the document of a source, again with a password, and frees it when it goes. */
function useSource(source: DocumentSource | undefined) {
  const [attempt, setAttempt] = useState<Attempt>({ source });
  const [opened, setOpened] = useState<Opened | null>(null);
  const [failed, setFailed] = useState<{ attempt: Attempt; reason: DocumentFailure } | null>(null);
  // While rendering: a password is never tried on the next document.
  if (attempt.source !== source) setAttempt({ source });

  useEffect(() => {
    if (!attempt.source) return;
    const { source, password } = attempt;
    const control = new AbortController();
    source.load(control.signal, password).then(
      (document) => {
        if (control.signal.aborted) return;
        setFailed(null);
        setOpened({ source, ...document });
      },
      (error: { reason?: DocumentFailure } | undefined) => {
        // Aborted, so nobody waits for it any more.
        if (!control.signal.aborted) setFailed({ attempt, reason: error?.reason ?? "broken" });
      },
    );
    return () => {
      control.abort();
      source.destroy();
      // What it had is freed, also when the same source comes back.
      setOpened(null);
    };
  }, [attempt]);

  const document = opened && opened.source === source ? opened : null;
  const failure = failed && failed.attempt.source === source ? failed : null;
  const opening = failure !== null && failure.attempt !== attempt;
  // A password that is being tried leaves its field where it is.
  const isAsking = failure?.reason === "password";
  return {
    document,
    failure: failure?.reason ?? null,
    status:
      !source || document
        ? ("ready" as const)
        : isAsking
          ? ("password" as const)
          : failure && !opening
            ? ("error" as const)
            : ("loading" as const),
    tried: failure?.attempt.password !== undefined,
    opening,
    open: (password?: string) => setAttempt({ source, password }),
  };
}

/**
 * Shows the pages of a document. Without children it has a toolbar and the pages; with children you
 * place DocumentViewerToolbar and DocumentViewerPages yourself, and what else you want beside them.
 *
 * It is 70% of the window high; a class such as `h-96` changes that.
 */
export const DocumentViewer = forwardRef<HTMLElement, DocumentViewerProps>(function DocumentViewer(
  {
    source,
    pages: pictures,
    page: pageProp,
    defaultPage = 1,
    onPageChange,
    zoom: zoomProp,
    defaultZoom = "width",
    onZoomChange,
    layout: layoutKind = "scroll",
    rotation: rotationProp,
    defaultRotation = 0,
    onRotationChange,
    tools = everyTool,
    href,
    fileName,
    label,
    renderOverlay,
    dimPages = false,
    labels: ownLabels,
    children,
    ...props
  },
  forwardedRef,
) {
  const labels = useMemo(() => ({ ...english, ...ownLabels }), [ownLabels]);
  const { document, status, failure, tried, opening, open } = useSource(source);
  const given: readonly DocumentPageInfo[] = pictures ?? document?.pages ?? noPages;
  // A list that is written into the props is a new one each time its owner renders. Laid out anew, it
  // would hold up whoever is scrolling.
  const [pages, setPages] = useState(given);
  if (pages !== given && !lieAlike(pages, given)) setPages(given);
  const count = pages.length;

  const [rawPage, setPage] = useControllableState({
    value: pageProp,
    defaultValue: defaultPage,
    onValueChange: onPageChange,
    name: "page",
  });
  const [zoom, setZoom] = useControllableState<DocumentZoom>({
    value: zoomProp,
    defaultValue: defaultZoom,
    onValueChange: onZoomChange,
    name: "zoom",
  });
  const [rotation, setRotation] = useControllableState<DocumentRotation>({
    value: rotationProp,
    defaultValue: defaultRotation,
    onValueChange: onRotationChange,
    name: "rotation",
  });
  const page = hold(rawPage, count);

  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [room, setRoom] = useState<{ width: number; height: number } | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (!scroller) return;
    return observeSize(
      scroller,
      ({ width, height }) => {
        // Hidden: it comes back as it was.
        if (width > 0 && height > 0) setRoom({ width, height });
      },
      { box: "content-box" },
    );
  }, [scroller]);

  // Only a single page depends on which one it is: turning over must not lay out all others again.
  const only = layoutKind === "single" ? page - 1 : 0;
  const rows = useMemo(() => pageRows(count, layoutKind, only), [count, layoutKind, only]);
  const layout = useMemo(
    () => (room && count > 0 ? layOutPages(pages, rows, rotation, zoom, room) : null),
    [pages, rows, rotation, zoom, room, count],
  );
  const scaleCss = useMemo(
    () => pageScaleCss(pages, rows, rotation, zoom),
    [pages, rows, rotation, zoom],
  );

  const firstRow = Math.max(
    0,
    rows.findIndex((row) => row.includes(page - 1)),
  );
  const [seen, setSeen] = useState<readonly [number, number] | null>(null);
  const [firstSeen, lastSeen] = seen ?? [firstRow, firstRow];

  /** What the view holds on to when the pages get another size. */
  const place = useRef<DocumentPlace>(topOf(page));
  /** Where to go once the pages are laid out. */
  const next = useRef<DocumentPlace | null>(topOf(page));
  /** The page that was asked for: a short last one never fills most of the view. */
  const pinned = useRef(true);
  /** How far we have scrolled ourselves, and what was laid out then. */
  const last = useRef<{
    layout: DocumentLayout;
    room: { width: number; height: number };
    zoom: DocumentZoom;
    left: number;
    top: number;
  } | null>(null);
  const [asked, ask] = useReducer((times: number) => times + 1, 0);

  /** Pages that somebody who holds the number has been told of and not yet passed back. */
  const told = useRef({ shown: page, waiting: new Set<number>() });
  const showPage = (to: number) => {
    if (to === told.current.shown) return;
    told.current.shown = to;
    if (pageProp !== undefined) told.current.waiting.add(to);
    setPage(to);
  };

  const look = () => {
    if (!scroller || !layout || !room) return;
    const [first, end] = rowsInView(layout, scroller.scrollTop, room.height);
    setSeen((now) => (now && now[0] === first && now[1] === end ? now : [first, end]));
    if (pinned.current || layoutKind === "single") return;
    showPage(
      (layout.rows[mainRow(layout, scroller.scrollTop, room.height)]?.pages[0] as number) + 1,
    );
  };

  // eslint-disable-next-line -- it keeps for later which page it told of, and nothing drawn shows it
  useIsomorphicLayoutEffect(() => {
    const { shown, waiting } = told.current;
    if (page === shown) waiting.clear();
    // An answer that comes late, while somebody has scrolled on, is no wish to go back.
    else if (!waiting.has(page)) {
      told.current = { shown: page, waiting: new Set() };
      next.current = topOf(page);
      pinned.current = true;
    }
    if (!scroller || !layout || !room) return;
    const before = last.current;
    const target =
      next.current ??
      (before && before.zoom !== zoom
        ? placeAt(before.layout, before.room, before)
        : place.current);
    next.current = null;
    place.current = target;
    const { left, top } = scrollFor(layout, room, target);
    // eslint-disable-next-line -- an element of the page, which is scrolled by writing to it
    scroller.scrollTop = top;
    setLeft(scroller, layout, room, left);
    // Read back: it goes no further than there are pages.
    last.current = {
      layout,
      room,
      zoom,
      left: leftOf(scroller, layout, room),
      top: scroller.scrollTop,
    };
    look();
  }, [scroller, layout, room, zoom, page, asked]);

  const onScroll = useStableCallback(() => {
    const before = last.current;
    if (!scroller || !layout || !room || !before) return;
    const [left, top] = [leftOf(scroller, layout, room), scroller.scrollTop];
    // Our own scrolling, which the browser tells us of a moment later.
    if (Math.abs(top - before.top) > 1 || Math.abs(left - before.left) > 1) {
      last.current = { layout, room, zoom, left, top };
      // At the very top it stays there when the frame gets wider.
      place.current =
        top <= 0
          ? { ...topOf((rows[0]?.[0] ?? 0) + 1), x: placeAt(layout, room, { left, top }).x }
          : placeAt(layout, room, { left, top });
      pinned.current = false;
      // What the wheel left there when it could zoom no further.
      next.current = null;
    }
    look();
  });

  const goTo = (to: number, wanted?: DocumentPlace) => {
    const page = hold(to, count);
    next.current = wanted ?? topOf(page);
    pinned.current = true;
    showPage(page);
    // The number may be the same, and the view a little further down.
    ask();
  };
  const goToPage = useStableCallback((to: number, at?: { x: number; y: number }) => {
    const index = hold(to, count) - 1;
    const info = pages[index];
    if (!at || !info) {
      goTo(to);
      return;
    }
    const { x, y } = turnedPlace(info, at.x, at.y, rotation);
    const isAlone = (rows.find((row) => row.includes(index))?.length ?? 1) < 2;
    // A third down: what comes before it is seen too.
    goTo(to, { page: index, x: isAlone ? x : 0.5, y, atX: 0.5, atY: 0.3 });
  });
  /** One page on, or the next two that face each other. */
  const step = useStableCallback((way: 1 | -1) => {
    if (count === 0) return;
    const all = layoutKind === "single" ? pageRows(count, "scroll", 0) : rows;
    const row = all[all.findIndex((row) => row.includes(page - 1)) + way];
    if (row) goTo((row[0] as number) + 1);
  });
  const previousPage = useStableCallback(() => step(-1));
  const nextPage = useStableCallback(() => step(1));

  const zoomTo = useStableCallback((to: DocumentZoom) => {
    if (typeof to === "string") setZoom(to);
    else if (to > 0) {
      setZoom(Math.round(Math.min(MOST_ZOOM, Math.max(LEAST_ZOOM, to)) * 1000) / 1000);
    }
  });
  const scale = layout?.scale ?? (typeof zoom === "number" ? zoom : null);
  const zoomBy = (way: 1 | -1) => {
    const to = nextZoom(scale ?? 1, way);
    if (to !== null) zoomTo(to);
  };
  const zoomIn = useStableCallback(() => zoomBy(1));
  const zoomOut = useStableCallback(() => zoomBy(-1));
  const rotateTo = useStableCallback((to: number) =>
    setRotation(((((Math.round(to / 90) % 4) + 4) % 4) * 90) as DocumentRotation),
  );

  /** The scale that the wheel is at, which turns several times between two renders. */
  const wheeled = useRef<number | null>(null);
  useEffect(() => {
    wheeled.current = null;
  });
  const onWheel = useStableCallback((event: WheelEvent) => {
    const before = last.current;
    // A pinch on a trackpad sends the same.
    if (!(event.ctrlKey || event.metaKey) || !scroller || !before) return;
    event.preventDefault();
    const lines = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
    const turned = Math.max(-25, Math.min(25, event.deltaY * lines));
    const to = (wheeled.current ?? before.layout.scale) * Math.exp(-turned / 100);
    wheeled.current = Math.min(MOST_ZOOM, Math.max(LEAST_ZOOM, to));
    const box = scroller.getBoundingClientRect();
    const [atX, atY] = [
      (event.clientX - box.left) / box.width,
      (event.clientY - box.top) / box.height,
    ];
    next.current = placeAt(before.layout, before.room, before, atX, atY);
    zoomTo(wheeled.current);
  });
  useEffect(() => {
    if (!scroller) return;
    // By hand: React listens to the wheel passively, and could not keep the page from zooming.
    scroller.addEventListener("wheel", onWheel, { passive: false });
    return () => scroller.removeEventListener("wheel", onWheel);
  }, [scroller, onWheel]);

  const onKeyDown = useStableCallback((event: KeyboardEvent<HTMLDivElement>) => {
    // Not from a field on a page, and not the browser's own keys, such as Ctrl and plus.
    if (event.target !== event.currentTarget || !scroller) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (key === "+" || key === "=") zoomIn();
    else if (key === "-" || key === "_") zoomOut();
    else if (layoutKind !== "single") return;
    else if (key === "Home") goTo(1);
    else if (key === "End") goTo(count);
    else if (key === "PageDown") {
      if (scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1) return;
      nextPage();
    } else if (key === "PageUp") {
      if (scroller.scrollTop > 1) return;
      // Back to where one came from: the end of the page before.
      if (page > 1) goTo(page - 1, { ...topOf(page - 1), y: 1, atY: 1, inset: -PAGE_ROOM });
    } else if (key === "ArrowLeft" || key === "ArrowRight") {
      if (scroller.scrollWidth > scroller.clientWidth) return;
      const isBack = (key === "ArrowLeft") !== isRtl(scroller);
      if (isBack) previousPage();
      else nextPage();
    } else return;
    event.preventDefault();
  });

  const { announce, region } = useAnnounce();
  const sayPage = useStableCallback(() => announce(labels.page(page, count)));
  const spoken = useRef(page);
  useEffect(() => {
    if (spoken.current === page) return;
    spoken.current = page;
    if (count > 0) sayPage();
  }, [page, count, sayPage]);

  // Another document begins with nothing marked, and at its first page unless its owner says another.
  const [highlights, setHighlights] = useState<readonly DocumentHighlight[]>([]);
  const began = useRef({ source, pageProp });
  useEffect(() => {
    const before = began.current;
    began.current = { source, pageProp };
    if (before.source === source) return;
    setHighlights([]);
    if (before.pageProp === pageProp) goToPage(1);
  }, [source, pageProp, goToPage]);

  const root = useRef<HTMLElement>(null);
  const fullscreen = useFullscreen(root);
  const ref = useMergedRefs(root, forwardedRef) as unknown as ForwardedRef<HTMLElement>;

  // The field for the password goes once it was right, and the focus with it.
  const wasAsking = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (status === "password") wasAsking.current = true;
    else if (wasAsking.current && scroller) {
      wasAsking.current = false;
      const { activeElement, body } = scroller.ownerDocument;
      if (!activeElement || activeElement === body) scroller.focus({ preventScroll: true });
    }
  }, [status, scroller]);

  const viewer: Viewer = {
    status,
    failure: status === "ready" ? null : failure,
    pages,
    page,
    pageCount: count,
    goToPage,
    previousPage,
    nextPage,
    zoom,
    scale,
    zoomTo,
    zoomIn,
    zoomOut,
    rotation,
    rotateTo,
    title: document?.title,
    outline: document?.outline ?? noOutline,
    source,
    pictures,
    highlights,
    setHighlights,
    labels,
    layoutKind,
    rows,
    layout,
    near: [
      Math.max(0, Math.min(firstSeen, rows.length - 1) - 1),
      Math.min(rows.length - 1, lastSeen + 1),
    ],
    scaleCss,
    scroller: setScroller,
    onScroll,
    onKeyDown,
    tried,
    opening,
    open,
    tools,
    href: runsScript(href) ? undefined : href,
    fileName,
    renderOverlay,
    dimPages,
    fullscreen,
    container: fullscreen.active ? root : undefined,
    region,
  };

  return usePart(
    "section",
    "document-viewer",
    cn(
      // A panel beside the pages takes the first or the last column of the second row.
      "relative isolate grid h-(--glowyx-document-viewer-height,70svh) w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)] overflow-clip rounded-(--glowyx-document-viewer-radius,--theme(--radius-xl)) border border-border bg-muted text-foreground",
      "data-fullscreen:h-full data-fullscreen:rounded-none data-fullscreen:border-0",
    ),
    {
      ...props,
      children: (
        <ViewerContext.Provider value={viewer}>
          {children ?? (
            <>
              <DocumentViewerToolbar />
              <DocumentViewerPages />
            </>
          )}
        </ViewerContext.Provider>
      ),
    },
    ref,
    {
      "aria-label": label ?? document?.title ?? labels.document,
      "data-status": status,
      "data-layout": layoutKind,
      "data-fullscreen": fullscreen.active ? "" : undefined,
    },
  );
});

const noPages: readonly DocumentPageInfo[] = [];
const noOutline: readonly DocumentOutlineEntry[] = [];

/** The top of a page, counted from 1, with the room above it. */
const topOf = (page: number): DocumentPlace => ({
  page: page - 1,
  x: 0.5,
  y: 0,
  atX: 0.5,
  atY: 0,
  inset: PAGE_ROOM,
});

const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";

/** From right to left a browser counts from the other side, and below 0. */
const farOf = (element: Element, layout: DocumentLayout, room: { width: number }) =>
  isRtl(element) ? Math.max(0, layout.width - room.width) : 0;
const leftOf = (element: Element, layout: DocumentLayout, room: { width: number }) =>
  element.scrollLeft + farOf(element, layout, room);
function setLeft(element: Element, layout: DocumentLayout, room: { width: number }, left: number) {
  element.scrollLeft = left - farOf(element, layout, room);
}

/** What the DocumentViewer around it shows and can do: for panels and buttons of your own. */
export function useDocumentViewer(): UseDocumentViewerReturn {
  const { status, failure, pages, page, pageCount, goToPage, previousPage, nextPage, ...viewer } =
    useViewer();
  const { zoom, scale, zoomTo, zoomIn, zoomOut, rotation, rotateTo } = viewer;
  const { title, outline, source, pictures, highlights, setHighlights } = viewer;
  return {
    ...{ status, failure, pages, page, pageCount, goToPage, previousPage, nextPage },
    ...{ zoom, scale, zoomTo, zoomIn, zoomOut, rotation, rotateTo },
    ...{ title, outline, source, pictures, highlights, setHighlights },
  };
}

type ToolProps = Omit<ButtonProps, "aria-label"> & { label: string };

/** A small button with an icon, whose tooltip also shows in full screen. */
function Tool({ label, disabled, ...props }: ToolProps) {
  const { container } = useViewer();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            disabled={disabled}
            // At the last page the focus stays where it was.
            focusableWhenDisabled
            {...props}
          />
        }
      />
      <TooltipContent container={container}>{label}</TooltipContent>
    </Tooltip>
  );
}

/** The same for a link. */
function ToolLink({
  label,
  href,
  children,
  ...props
}: ComponentPropsWithoutRef<"a"> & { label: string }) {
  const { container } = useViewer();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <a
            href={href}
            aria-label={label}
            data-slot="document-viewer-link"
            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
            {...props}
          >
            {children}
          </a>
        }
      />
      <TooltipContent container={container}>{label}</TooltipContent>
    </Tooltip>
  );
}

function PageField() {
  const { page, pageCount, goToPage, labels, status } = useViewer();
  const [typed, setTyped] = useState<string | null>(null);
  const commit = () => {
    if (typed === null) return;
    setTyped(null);
    const to = Number.parseInt(typed, 10);
    if (!Number.isNaN(to) && hold(to, pageCount) !== page) goToPage(to);
  };
  return (
    <Input
      size="sm"
      inputMode="numeric"
      autoComplete="off"
      aria-label={labels.pageNumber}
      disabled={status !== "ready" || pageCount === 0}
      value={typed ?? String(page)}
      onChange={(event) => setTyped(event.currentTarget.value)}
      onFocus={(event) => event.currentTarget.select()}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Enter") {
          // It goes to the page, and doesn't send the form around it.
          event.preventDefault();
          commit();
        } else if (event.key === "Escape" && typed !== null) {
          event.stopPropagation();
          setTyped(null);
        }
      }}
      className="w-12 px-1.5 text-center tabular-nums"
    />
  );
}

const presets = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const inPercent = (scale: number) => `${Math.round(scale * 100)}%`;

export interface DocumentViewerToolbarOwnProps {
  /** Buttons of your own, before those that turn, save and print. */
  children?: ReactNode | undefined;
}

export type DocumentViewerToolbarProps = DocumentViewerToolbarOwnProps & PartProps<"div">;

/** The bar with the page's number in the middle. In a narrow frame most of it moves into a menu. */
export const DocumentViewerToolbar = forwardRef<HTMLElement, DocumentViewerToolbarProps>(
  function DocumentViewerToolbar({ children, ...props }, ref) {
    const viewer = useViewer();
    const { labels, page, pageCount, rows, layoutKind, zoom, scale, rotation, href } = viewer;
    const { container, fullscreen, fileName } = viewer;
    const has = (tool: DocumentViewerTool) => viewer.tools.includes(tool);
    const isOff = viewer.status !== "ready" || pageCount === 0;
    const isLast =
      layoutKind === "single" ? page >= pageCount : rows.at(-1)?.includes(page - 1) !== false;
    const isSingle = layoutKind === "single";
    const [Back, On] = isSingle
      ? [ChevronLeftIcon, ChevronRightIcon]
      : [ChevronUpIcon, ChevronDownIcon];
    const turn = isSingle ? "rtl:rotate-180" : undefined;
    const shown =
      scale === null ? (zoom === "page" ? labels.zoomPage : labels.zoomWidth) : inPercent(scale);
    const [isLeast, isMost] = [
      scale !== null && nextZoom(scale, -1) === null,
      scale !== null && nextZoom(scale, 1) === null,
    ];
    const file = has("download") && href;
    const paper = has("print") && href;
    const screen = has("fullscreen") && fullscreen.supported;
    const hasOthers = has("rotate") || file || paper || screen;
    const hasMenu = has("zoom") || hasOthers;
    const FullIcon = fullscreen.active ? MinimizeIcon : MaximizeIcon;
    const fullLabel = fullscreen.active ? labels.exitFullscreen : labels.enterFullscreen;

    const sizes = (values: readonly number[]) => (
      <MenuRadioGroup
        value={zoom}
        onValueChange={(value: DocumentZoom) => viewer.zoomTo(value)}
        aria-label={labels.zoom(shown)}
      >
        <MenuRadioItem value="width" closeOnClick>
          {labels.zoomWidth}
        </MenuRadioItem>
        <MenuRadioItem value="page" closeOnClick>
          {labels.zoomPage}
        </MenuRadioItem>
        {values.map((value) => (
          <MenuRadioItem key={value} value={value} closeOnClick>
            {inPercent(value)}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    );

    return usePart(
      "div",
      "document-viewer-toolbar",
      "@container/tools col-span-full row-start-1 border-border border-b bg-card text-card-foreground",
      {
        ...props,
        children: (
          <div
            data-slot="document-viewer-tools"
            className="flex min-h-12 flex-wrap items-center justify-between gap-x-2 gap-y-1 px-2 py-1.5 @xl/tools:grid @xl/tools:grid-cols-[1fr_auto_1fr]"
          >
            <div
              data-slot="document-viewer-zoom"
              className="hidden items-center gap-0.5 @xl/tools:flex"
            >
              {has("zoom") && (
                <>
                  <Tool label={labels.zoomOut} disabled={isOff || isLeast} onClick={viewer.zoomOut}>
                    <MinusIcon aria-hidden="true" />
                  </Tool>
                  <Menu>
                    <MenuTrigger
                      disabled={isOff}
                      render={
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={labels.zoom(shown)}
                          className="min-w-16 px-2 tabular-nums"
                        />
                      }
                    >
                      {shown}
                    </MenuTrigger>
                    <MenuContent container={container}>{sizes(presets)}</MenuContent>
                  </Menu>
                  <Tool label={labels.zoomIn} disabled={isOff || isMost} onClick={viewer.zoomIn}>
                    <PlusIcon aria-hidden="true" />
                  </Tool>
                </>
              )}
            </div>
            <div data-slot="document-viewer-page-tools" className="flex items-center gap-0.5">
              {has("page") && (
                <>
                  <Tool
                    label={labels.previousPage}
                    disabled={isOff || page <= 1}
                    onClick={viewer.previousPage}
                  >
                    <Back aria-hidden="true" data-slot="document-viewer-icon" className={turn} />
                  </Tool>
                  <PageField />
                  <span
                    data-slot="document-viewer-count"
                    className="whitespace-nowrap px-1.5 text-muted-foreground text-sm tabular-nums"
                  >
                    {isOff ? null : labels.pageCount(pageCount)}
                  </span>
                  <Tool
                    label={labels.nextPage}
                    disabled={isOff || isLast}
                    onClick={viewer.nextPage}
                  >
                    <On aria-hidden="true" data-slot="document-viewer-icon" className={turn} />
                  </Tool>
                </>
              )}
            </div>
            <div
              data-slot="document-viewer-file-tools"
              className="ms-auto flex min-w-0 items-center justify-end gap-0.5"
            >
              {children}
              <div
                data-slot="document-viewer-wide-tools"
                className="hidden items-center gap-0.5 @xl/tools:flex"
              >
                {has("rotate") && (
                  <Tool
                    label={labels.rotate}
                    disabled={isOff}
                    onClick={() => viewer.rotateTo(rotation + 90)}
                  >
                    <RotateCwIcon aria-hidden="true" />
                  </Tool>
                )}
                {file && (
                  <ToolLink label={labels.download} href={file} download={fileName ?? true}>
                    <DownloadIcon aria-hidden="true" />
                  </ToolLink>
                )}
                {paper && (
                  <ToolLink label={labels.print} href={paper} target="_blank" rel="noopener">
                    <PrinterIcon aria-hidden="true" />
                  </ToolLink>
                )}
                {screen && (
                  <Tool label={fullLabel} onClick={fullscreen.toggle}>
                    <FullIcon aria-hidden="true" />
                  </Tool>
                )}
              </div>
              {hasMenu && (
                <Menu>
                  <MenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={labels.more}
                        className="@xl/tools:hidden"
                      />
                    }
                  >
                    <EllipsisIcon aria-hidden="true" />
                  </MenuTrigger>
                  <MenuContent align="end" container={container}>
                    {has("zoom") && (
                      <>
                        <MenuItem
                          closeOnClick={false}
                          disabled={isOff || isMost}
                          onClick={viewer.zoomIn}
                        >
                          <PlusIcon aria-hidden="true" />
                          {labels.zoomIn}
                        </MenuItem>
                        <MenuItem
                          closeOnClick={false}
                          disabled={isOff || isLeast}
                          onClick={viewer.zoomOut}
                        >
                          <MinusIcon aria-hidden="true" />
                          {labels.zoomOut}
                        </MenuItem>
                        {isOff ? null : sizes([1])}
                        {hasOthers ? <MenuSeparator /> : null}
                      </>
                    )}
                    {has("rotate") && (
                      <MenuItem
                        closeOnClick={false}
                        disabled={isOff}
                        onClick={() => viewer.rotateTo(rotation + 90)}
                      >
                        <RotateCwIcon aria-hidden="true" />
                        {labels.rotate}
                      </MenuItem>
                    )}
                    {file && (
                      <MenuLinkItem href={file} download={fileName ?? true}>
                        <DownloadIcon aria-hidden="true" />
                        {labels.download}
                      </MenuLinkItem>
                    )}
                    {paper && (
                      <MenuLinkItem href={paper} target="_blank" rel="noopener">
                        <PrinterIcon aria-hidden="true" />
                        {labels.print}
                      </MenuLinkItem>
                    )}
                    {screen && (
                      <MenuItem onClick={fullscreen.toggle}>
                        <FullIcon aria-hidden="true" />
                        {fullLabel}
                      </MenuItem>
                    )}
                  </MenuContent>
                </Menu>
              )}
            </div>
          </div>
        ),
      },
      ref,
      { role: "group", "aria-label": labels.toolbar },
    );
  },
);

/** How wide the browser's own letters are, to stretch them to those of the document. */
let ruler: CanvasRenderingContext2D | null | undefined;
function stretchOf(text: string, width: number, height: number): number {
  ruler ??= document.createElement("canvas").getContext("2d");
  if (!ruler) return 1;
  ruler.font = "100px sans-serif";
  const natural = (ruler.measureText(text).width * height) / 100;
  return natural > 0 && width > 0 ? width / natural : 1;
}

const lineOf = (text: string) => {
  let end = text.length;
  while (text[end - 1] === "\n") end--;
  return text.slice(0, end);
};

const px = (value: number) =>
  `calc(var(--glowyx-document-viewer-scale) * ${Number(value.toFixed(3))})`;

/** The words of a page where they stand in it, unseen, to be selected, searched and read aloud. */
function Words({ words }: { words: readonly DocumentText[] }) {
  // Not while rendering: a server has no letters to measure.
  const [stretch, setStretch] = useState<readonly number[]>([]);
  useIsomorphicLayoutEffect(() => {
    setStretch(words.map(({ text, width, height }) => stretchOf(lineOf(text), width, height)));
  }, [words]);
  return (
    <div
      data-slot="document-viewer-text"
      // Forced colours would paint letters that nobody should see over those of the page.
      className="absolute inset-0 overflow-clip font-sans text-transparent leading-none forced-color-adjust-none selection:bg-primary/30 selection:text-transparent"
    >
      {words.map(({ text, x, y, height }, i) => {
        const line = lineOf(text);
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: the words of a page have no other name
          <span key={i} data-slot="document-viewer-words">
            <span
              data-slot="document-viewer-line"
              className="absolute origin-top-left whitespace-pre"
              // Physical: a page has a left and a right of its own, whatever language is around it.
              style={{
                left: px(x),
                top: px(y),
                fontSize: px(height),
                fontFamily: "sans-serif",
                transform: `scaleX(${Number((stretch[i] ?? 1).toFixed(4))})`,
              }}
            >
              {line}
            </span>
            {/* So that what is copied has the lines of the page. */}
            {line === text ? null : <br />}
          </span>
        );
      })}
    </div>
  );
}

const describe = (labels: DocumentViewerLabels, failure: DocumentFailure | null) =>
  failure === "not-found"
    ? labels.notFound
    : failure === "cross-origin"
      ? labels.crossOrigin
      : labels.broken;

function PageError({ text }: { text: string }) {
  return (
    <p
      data-slot="document-viewer-page-error"
      className="absolute inset-0 flex items-center justify-center p-4 text-center text-foreground text-sm"
    >
      {text}
    </p>
  );
}

/** Of a drawing that is stretched for now, until the zoom rests. */
const REST = 150;

function DrawnPage({
  source,
  index,
  scale,
  labels,
}: {
  source: DocumentSource;
  index: number;
  scale: number | null;
  labels: DocumentViewerLabels;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [words, setWords] = useState<readonly DocumentText[] | null>(null);
  const [broken, setBroken] = useState(false);
  const isDrawn = useRef(false);

  useEffect(() => {
    const element = canvas.current;
    return () => {
      isDrawn.current = false;
      // Safari keeps the memory of a canvas that nobody sees any more.
      if (element) element.width = element.height = 0;
    };
  }, []);

  useEffect(() => {
    const element = canvas.current;
    if (!element || scale === null) return;
    const control = new AbortController();
    const draw = () =>
      source.draw(index, element, scale, control.signal).then(
        () => {
          if (control.signal.aborted) return;
          isDrawn.current = true;
          setBroken(false);
        },
        () => {
          if (!control.signal.aborted) setBroken(true);
        },
      );
    const timer = isDrawn.current ? setTimeout(draw, REST) : undefined;
    if (timer === undefined) draw();
    return () => {
      clearTimeout(timer);
      control.abort();
    };
  }, [source, index, scale]);

  useEffect(() => {
    let isOver = false;
    const found = (words: readonly DocumentText[]) => {
      if (!isOver) setWords(words);
    };
    // Words that can't be read leave a page that can be seen.
    (source.text?.(index) ?? Promise.resolve([])).then(found, () => found([]));
    return () => {
      isOver = true;
    };
  }, [source, index]);

  const isSilent = words !== null && !words.some(({ text }) => text.trim());
  return (
    <>
      <canvas
        ref={canvas}
        data-slot="document-viewer-canvas"
        {...(isSilent && !broken
          ? { role: "img", "aria-label": labels.noText }
          : { "aria-hidden": true })}
        // Without a size of its own, or the empty one has the shape that canvases begin with.
        className="absolute inset-0 size-full"
      />
      {broken ? <PageError text={labels.pageError} /> : null}
      {words && !isSilent && !broken ? <Words words={words} /> : null}
    </>
  );
}

function PicturePage({
  picture,
  labels,
}: {
  picture: DocumentPicture;
  labels: DocumentViewerLabels;
}) {
  const { src, alt, text } = picture;
  const { status, ref, onLoad, onError } = useImageStatus(src);
  const hasText = typeof text === "string" ? text.trim() !== "" : (text?.length ?? 0) > 0;
  if (status === "error") return <PageError text={labels.pageError} />;
  return (
    <>
      <img
        ref={ref}
        onLoad={onLoad}
        onError={onError}
        src={src}
        alt={alt ?? (hasText ? "" : labels.noText)}
        decoding="async"
        draggable={false}
        data-slot="document-viewer-image"
        className="absolute inset-0 size-full max-w-none"
      />
      {typeof text === "string" && hasText ? (
        <p data-slot="document-viewer-text" className="sr-only">
          {text}
        </p>
      ) : null}
      {typeof text === "object" && hasText ? <Words words={text} /> : null}
    </>
  );
}

interface PageProps {
  index: number;
  count: number;
  info: DocumentPageInfo;
  rotation: number;
  labels: DocumentViewerLabels;
  dim: boolean;
  /** What only a page near the view has. */
  children: ReactNode;
}

/** The empty paper, which every page has from the start. */
const Page = memo(function Page({
  index,
  count,
  info,
  rotation,
  labels,
  dim,
  children,
}: PageProps) {
  const turned = turnedPage(info, rotation);
  return (
    // biome-ignore lint/a11y/useSemanticElements: a page is no fieldset
    <div
      role="group"
      aria-label={labels.page(index + 1, count)}
      data-slot="document-viewer-page"
      data-page={index + 1}
      // Paper is white in dark mode too, so what is laid over it takes the colours of the light one.
      className="light relative shrink-0 bg-white text-foreground shadow-md outline-1 outline-black/10"
      style={{
        width: px(turned.width),
        height: px(turned.height),
        filter: dim ? "var(--glowyx-if-dark, brightness(0.85))" : undefined,
      }}
    >
      <div
        data-slot="document-viewer-sheet"
        className="absolute top-1/2"
        style={{
          left: "50%",
          width: px(info.width),
          height: px(info.height),
          transform: `translate(-50%, -50%)${rotation ? ` rotate(${rotation}deg)` : ""}`,
        }}
      >
        {children}
      </div>
    </div>
  );
});

function Highlights({ of }: { of: readonly DocumentHighlight[] }) {
  return of.map(({ x, y, width, height, current }, i) => (
    <span
      // biome-ignore lint/suspicious/noArrayIndexKey: passages have no other name
      key={i}
      aria-hidden="true"
      data-slot="document-viewer-highlight"
      data-current={current ? "" : undefined}
      // An outline besides the tint, which some people can't tell from the paper.
      className="pointer-events-none absolute rounded-[2px] bg-warning/30 outline-1 outline-warning data-current:outline-2 data-current:outline-foreground"
      style={{ left: px(x), top: px(y), width: px(width), height: px(height) }}
    />
  ));
}

function Password() {
  const { labels, open, opening, tried, href } = useViewer();
  const id = useId();
  const [password, setPassword] = useState("");
  const isWrong = tried && !opening;
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (isWrong) field.current?.select();
  }, [isWrong]);
  const submit = () => {
    if (password && !opening) open(password);
  };
  return (
    <Message icon={<LockIcon aria-hidden="true" />} text={labels.password}>
      {/* No form: the viewer may stand in one. */}
      <div data-slot="document-viewer-password" className="flex w-full max-w-xs flex-col gap-2">
        <Label htmlFor={id}>{labels.passwordField}</Label>
        <div data-slot="document-viewer-password-row" className="flex gap-2">
          <Input
            ref={field}
            id={id}
            type="password"
            autoComplete="off"
            value={password}
            aria-invalid={isWrong || undefined}
            aria-describedby={isWrong ? `${id}-wrong` : undefined}
            onChange={(event) => setPassword(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              submit();
            }}
          />
          <Button loading={opening} onClick={submit}>
            {labels.passwordOpen}
          </Button>
        </div>
        {isWrong ? (
          <p
            id={`${id}-wrong`}
            role="alert"
            data-slot="document-viewer-password-wrong"
            className="text-destructive text-sm"
          >
            {labels.passwordWrong}
          </p>
        ) : null}
      </div>
      {href ? <OpenLink /> : null}
    </Message>
  );
}

function OpenLink() {
  const { href, labels } = useViewer();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      data-slot="document-viewer-open"
      className="inline-flex min-h-6 items-center gap-1.5 rounded-sm text-primary text-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
    >
      {labels.open}
      <ExternalLinkIcon aria-hidden="true" data-slot="document-viewer-icon" className="size-3.5" />
    </a>
  );
}

function Message({
  icon,
  text,
  isAlert = false,
  children,
}: {
  icon?: ReactElement | undefined;
  text?: string | undefined;
  isAlert?: boolean | undefined;
  children?: ReactNode | undefined;
}) {
  return (
    <div
      data-slot="document-viewer-message"
      className="absolute inset-0 flex flex-col items-center overflow-y-auto p-6 text-sm *:shrink-0"
    >
      <div
        data-slot="document-viewer-message-body"
        className="my-auto flex w-full flex-col items-center gap-4 text-center [&:has(input)>div]:text-start"
      >
        {icon ? (
          <span
            data-slot="document-viewer-message-icon"
            className="text-muted-foreground [&_svg]:size-6"
          >
            {icon}
          </span>
        ) : null}
        {text ? (
          <p
            role={isAlert ? "alert" : undefined}
            data-slot="document-viewer-message-text"
            className="max-w-sm text-balance"
          >
            {text}
          </p>
        ) : null}
        {children}
      </div>
    </div>
  );
}

export type DocumentViewerPagesProps = Omit<PartProps<"div">, "children">;

/** The pages, in a box that scrolls. Before they are there it says what goes on, or what went wrong. */
export const DocumentViewerPages = forwardRef<HTMLElement, DocumentViewerPagesProps>(
  function DocumentViewerPages(props, ref) {
    const viewer = useViewer();
    const { status, failure, open, opening, labels, href, region } = viewer;
    const { source, pictures, pages, rows, near, layout, scaleCss, rotation, dimPages } = viewer;
    const { renderOverlay, highlights, scroller, onScroll, onKeyDown } = viewer;

    /** What is on a page near the view. */
    const contentOf = (index: number) => {
      const info = pages[index] as DocumentPageInfo;
      const marked = highlights.filter(({ page }) => page === index + 1);
      const picture = pictures?.[index];
      return (
        <>
          {source ? (
            <DrawnPage
              source={source}
              index={index}
              scale={layout?.scale ?? null}
              labels={labels}
            />
          ) : null}
          {picture ? <PicturePage picture={picture} labels={labels} /> : null}
          {marked.length > 0 ? <Highlights of={marked} /> : null}
          {renderOverlay?.({ page: index + 1, width: info.width, height: info.height })}
        </>
      );
    };

    let body: ReactNode;
    if (status === "loading") {
      body = (
        <Message>
          <Spinner label={labels.loading} className="size-6 text-muted-foreground" />
          {href ? <OpenLink /> : null}
        </Message>
      );
    } else if (status === "password") body = <Password />;
    else if (status === "error") {
      body = (
        <Message
          isAlert
          icon={<FileWarningIcon aria-hidden="true" />}
          text={describe(labels, failure)}
        >
          {failure === "not-found" ? (
            <Button variant="outline" size="sm" onClick={() => open()}>
              {labels.retry}
            </Button>
          ) : null}
          {href ? <OpenLink /> : null}
        </Message>
      );
    } else if (pages.length === 0) body = <Message text={labels.empty} />;
    else {
      body = (
        // biome-ignore lint/a11y/useSemanticElements: the pages are no fieldset
        <div
          ref={scroller}
          role="group"
          aria-label={labels.pages}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls is scrolled by keys too
          tabIndex={0}
          onScroll={onScroll}
          onKeyDown={onKeyDown}
          data-slot="document-viewer-scroller"
          className={cn(
            // The place on the page is held by us: the browser's own way would count twice.
            "absolute inset-0 overflow-auto overscroll-x-contain [overflow-anchor:none] [scrollbar-color:var(--input)_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin]",
            "focus-visible:-outline-offset-3 focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring",
          )}
          style={{ containerType: "size" }}
        >
          <div
            data-slot="document-viewer-rows"
            className="flex min-h-full w-max min-w-full flex-col items-center justify-center"
            style={
              {
                "--glowyx-document-viewer-scale": scaleCss,
                gap: PAGE_ROOM,
                padding: PAGE_ROOM,
              } as CSSProperties
            }
          >
            {rows.map((row, i) => (
              <div
                key={row[0]}
                data-slot="document-viewer-row"
                className="flex shrink-0 items-center"
                style={{ gap: PAGE_GAP }}
              >
                {row.map((index) => (
                  <Page
                    key={index}
                    index={index}
                    count={pages.length}
                    info={pages[index] as DocumentPageInfo}
                    rotation={rotation}
                    labels={labels}
                    dim={dimPages}
                  >
                    {i >= near[0] && i <= near[1] ? contentOf(index) : null}
                  </Page>
                ))}
              </div>
            ))}
          </div>
        </div>
      );
    }

    return usePart(
      "div",
      "document-viewer-pages",
      "relative col-start-2 row-start-2 min-h-0 min-w-0",
      {
        ...props,
        children: (
          <>
            {body}
            {region}
          </>
        ),
      },
      ref,
      { "aria-busy": status === "loading" || opening || undefined },
    );
  },
);
