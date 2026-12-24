"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";

export interface UseFullscreenOptions {
  /** The video inside, for an iPhone: it can show nothing but a video over the whole screen. */
  video?: RefObject<HTMLVideoElement | null> | undefined;
  /** Called when it has begun or ended, however that came about. */
  onActiveChange?: ((active: boolean) => void) | undefined;
}

export interface UseFullscreenReturn {
  /** Whether it can be done here. `false` on a server and in the first render. */
  supported: boolean;
  /** Whether the element is over the whole screen now. */
  active: boolean;
  /** Asks for it. Browsers say yes only while they handle a press or a key. */
  enter: () => void;
  exit: () => void;
  toggle: () => void;
}

/** Safari's own names: on an iPad before 16.4, on a Mac, and the video's on an iPhone. */
interface SafariDocument extends Document {
  webkitFullscreenEnabled?: boolean | undefined;
  webkitFullscreenElement?: Element | null | undefined;
  webkitExitFullscreen?: (() => void) | undefined;
}
interface SafariElement extends Element {
  webkitRequestFullscreen?: (() => void) | undefined;
}
interface SafariVideo extends HTMLVideoElement {
  webkitDisplayingFullscreen?: boolean | undefined;
  webkitEnterFullscreen?: (() => void) | undefined;
  webkitExitFullscreen?: (() => void) | undefined;
}

const CHANGES = ["fullscreenchange", "webkitfullscreenchange"];
const VIDEO_CHANGES = ["webkitbeginfullscreen", "webkitendfullscreen"];

/** Whether this page may put any element over the whole screen. */
const anyElement = (page: SafariDocument) =>
  Boolean(page.fullscreenEnabled ?? page.webkitFullscreenEnabled);

/** Seen from the element's own tree: from outside, a shadow root's host stands for all in it. */
function isFull(element: Element): boolean {
  const root = element.getRootNode() as Document | ShadowRoot;
  const page: SafariDocument = element.ownerDocument;
  return (root.fullscreenElement ?? page.webkitFullscreenElement) === element;
}

/** Runs one of the browser's calls. A refusal, thrown or promised, leaves everything as it was. */
function attempt(call: () => unknown): void {
  try {
    Promise.resolve(call()).catch(() => {});
  } catch {
    // As said above.
  }
}

function endFullscreen(element: HTMLElement | null, film: SafariVideo | null): void {
  const page: SafariDocument | undefined = element?.ownerDocument;
  attempt(() => {
    if (!page || !anyElement(page)) return film?.webkitExitFullscreen?.();
    return page.exitFullscreen ? page.exitFullscreen() : page.webkitExitFullscreen?.();
  });
}

/**
 * Puts the element in `ref` over the whole screen, and says when that begins and ends. `active` follows
 * the browser and not the calls: Escape, a gesture or another element can end it at any time.
 */
export function useFullscreen(
  ref: RefObject<HTMLElement | null>,
  { video, onActiveChange }: UseFullscreenOptions = {},
): UseFullscreenReturn {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);

  const latest = useRef({ ref, video, onActiveChange });
  const told = useRef(false);
  const held = useRef<{
    element: HTMLElement | null;
    film: SafariVideo | null;
    leave: () => void;
  } | null>(null);

  // No dependencies on purpose: a look after every render finds an element that comes later, or that
  // React put in another's place.
  useEffect(() => {
    latest.current = { ref, video, onActiveChange };
    const element = ref.current;
    const film: SafariVideo | null = video?.current ?? null;
    if (held.current?.element === element && held.current.film === film) return;
    held.current?.leave();

    const page = element?.ownerDocument;
    const any = page !== undefined && anyElement(page);

    const isActive = () =>
      any ? element !== null && isFull(element) : film?.webkitDisplayingFullscreen === true;
    const look = () => {
      setSupported(any || typeof film?.webkitEnterFullscreen === "function");
      const now = isActive();
      if (now === told.current) return;
      told.current = now;
      setActive(now);
      latest.current.onActiveChange?.(now);
    };
    for (const change of CHANGES) page?.addEventListener(change, look);
    for (const change of VIDEO_CHANGES) film?.addEventListener(change, look);
    held.current = {
      element,
      film,
      leave() {
        for (const change of CHANGES) page?.removeEventListener(change, look);
        for (const change of VIDEO_CHANGES) film?.removeEventListener(change, look);
        if (isActive()) endFullscreen(element, film);
      },
    };
    look();
  });

  useEffect(
    () => () => {
      held.current?.leave();
      held.current = null;
    },
    [],
  );

  const enter = useCallback(() => {
    const { ref, video } = latest.current;
    const element: SafariElement | null = ref.current;
    if (element && anyElement(element.ownerDocument)) {
      if (isFull(element)) return;
      attempt(() =>
        element.requestFullscreen
          ? element.requestFullscreen()
          : element.webkitRequestFullscreen?.(),
      );
      return;
    }
    const film: SafariVideo | null | undefined = video?.current;
    attempt(() => film?.webkitEnterFullscreen?.());
  }, []);

  const exit = useCallback(() => {
    if (!told.current) return;
    const { ref, video } = latest.current;
    endFullscreen(ref.current, video?.current ?? null);
  }, []);

  const toggle = useCallback(() => {
    if (told.current) exit();
    else enter();
  }, [enter, exit]);

  return { supported, active, enter, exit, toggle };
}
