/**
 * What moves the view of a Conversation, apart from following its end. It keeps what one reads where it is
 * while something above it gets higher or lower, and it makes the room that a question at the top needs
 * below it. Kept free of "use client" so any module can import it.
 */
import { type ScrollToElementOptions, scrollToElement } from "./scroll-to.js";

/** A place that the view goes to and keeps to. Without `to` it only stays where it is. */
export interface ConversationRide {
  to?: HTMLElement | undefined;
  options?: Pick<ScrollToElementOptions, "block" | "focus" | "smooth"> | undefined;
  /** It is a question that stays at the top while its answer comes. */
  isTurn?: boolean | undefined;
  /** Hears whether it has arrived. */
  done?: ((arrived: boolean) => void) | undefined;
}

/**
 * `"asked"`: the reader has written a message. `"replaced"`: another chat has come in place of this one.
 * `"back"`: the reader has scrolled to the end.
 */
export type ConversationNews = "asked" | "replaced" | "back";

/** So far below the top of the view does a message come to stand, in px. The view's scroll-padding says it too. */
const GAP = 16;
/** A question is seen up to this share of the view. The start of a longer one is out of it, or its answer would be. */
const SHARE = 0.4;
/** So close to the end counts as being there, in px. As in useStickToBottom. */
const NEAR = 48;

const MESSAGES = "[data-slot=message],[data-message-id]";
const QUESTIONS = "[data-slot=message][data-from=user]";

type Tell = (news: ConversationNews, question?: HTMLElement) => void;

export function createConversationKeeper() {
  let tell: Tell = () => {};
  let viewport: HTMLElement | null = null;
  let column: HTMLElement | null = null;
  /** Whether somebody else keeps the end in view. */
  let follows = true;
  /** What stands how far from the top of the view: first what is furthest in, last its message. */
  let places: [element: Element, top: number][] = [];
  /** The view when they stood there. */
  let seen = { top: 0, height: 0, room: 0 };
  /** The question that is kept at the top, and where exactly. */
  let pinned: HTMLElement | null = null;
  let pinnedAt = GAP;
  /** The height of the room below the messages. */
  let space = 0;
  let ride: ConversationRide | null = null;
  let lastQuestion: Element | undefined;
  let sizes: ResizeObserver | undefined;
  let changes: MutationObserver | undefined;

  const all = (selector: string) =>
    Array.from(column?.querySelectorAll<HTMLElement>(selector) ?? []);

  /** How far below the top of the view an element begins, or ends. */
  const topOf = (view: HTMLElement, element: Element, edge: "top" | "bottom" = "top") => {
    const { top, height } = view.getBoundingClientRect();
    // In a dialog that is still growing everything is drawn smaller than it is.
    return (element.getBoundingClientRect()[edge] - top) / (height / view.offsetHeight || 1);
  };

  /** Gives the room below the messages its height: what the question needs, or what is in view of it. */
  const fill = (view: HTMLElement) => {
    if (!column) return;
    if (!pinned?.isConnected) pinned = null;
    const end = topOf(view, column, "bottom");
    const room = pinned
      ? view.clientHeight - pinnedAt - end + topOf(view, pinned)
      : Math.min(space, view.clientHeight - end);
    // Less the noise of places that are fractions, or it would tremble while the view glides.
    space = Math.max(0, Math.ceil(room - 0.1));
    // A margin: no ResizeObserver hears of it, so none is told about it while it tells others.
    column.style.marginBottom = space > 0 ? `${space}px` : "";
  };

  const look = (view: HTMLElement) => {
    seen = { top: view.scrollTop, height: view.scrollHeight, room: view.clientHeight };
  };

  /** Notes what one is reading. */
  const remember = (view: HTMLElement) => {
    look(view);
    places = [];
    if (pinned) {
      places = [[pinned, pinnedAt]];
      return;
    }
    const edge = view.getBoundingClientRect().top;
    const isSeen = (element: Element) => {
      const { bottom, height } = element.getBoundingClientRect();
      return (
        height > 0 &&
        bottom > edge &&
        // What sticks to the view says nothing about what moves under it.
        !/sticky|fixed/.test(getComputedStyle(element).position) &&
        // It has just come into view and isn't drawn yet, so nobody reads it, and its height is a guess.
        element.firstElementChild?.checkVisibility?.({ contentVisibilityAuto: true }) !== false
      );
    };
    let from: Element | undefined = all(MESSAGES).find(isSeen);
    while (from) {
      places.unshift([from, topOf(view, from)]);
      // It begins above the view, where something in it may fold up. So what is further in counts first.
      const isCut: boolean = from.getBoundingClientRect().top < edge;
      from = isCut ? Array.from(from.children).find(isSeen) : undefined;
    }
  };

  /** Runs before each paint in which sizes have changed, and after each step of the scrolling. */
  const settle = () => {
    const view = viewport;
    // In a closed tab it has no size, and the place in it is still the reader's.
    if (!view?.clientHeight || !column) return;
    if (ride) {
      fill(view);
      return;
    }
    const { scrollTop, scrollHeight, clientHeight } = view;
    const left = scrollHeight - clientHeight - scrollTop;
    let moved = scrollTop - seen.top;
    // With less in it than before the browser moves the view as well, and never further than it has to.
    const isCut =
      moved < 0 && left < 1 && (scrollHeight !== seen.height || clientHeight !== seen.room);
    const isReader = Math.abs(moved) >= 1 && !isCut;
    if (isReader) pinned = null;
    fill(view);
    if (pinned) moved = 0;

    const place = follows
      ? undefined
      : places.find(([element]) => element.getClientRects().length > 0);
    if (place) {
      const shift = topOf(view, place[0]) - place[1] + moved;
      if (Math.abs(shift) >= 1) view.scrollTo({ top: view.scrollTop + shift, behavior: "instant" });
    }
    if (!place || Math.abs(moved) >= 1) remember(view);
    else {
      look(view);
      // Less than a pixel isn't lost, or slow scrolling would be taken for something that has grown.
      seen.top -= moved;
    }
    // While the end is followed, it was the following that moved it.
    if (isReader && !follows && moved > 0 && left <= NEAR) tell("back");
  };

  const read = (records: readonly MutationRecord[]) => {
    const asked = new Set<Element>();
    for (const { addedNodes } of records) {
      for (const node of addedNodes) {
        if (node.nodeType !== 1 || !node.isConnected) continue;
        const element = node as Element;
        if (element.matches(QUESTIONS)) asked.add(element);
        else for (const each of element.querySelectorAll(QUESTIONS)) asked.add(each);
      }
    }
    if (asked.size === 0) return;
    const before = lastQuestion;
    const question = all(QUESTIONS).at(-1);
    lastQuestion = question;
    // Older ones, put in front.
    if (!question || question === before) return;
    const last = all(MESSAGES).at(-1);
    /** A question that comes with its whole answer is a chat that somebody opens. */
    const isWhole = last !== question && last?.dataset.status === "done";
    if (before?.isConnected ? asked.size === 1 : asked.size === 1 && !isWhole) {
      tell("asked", question);
    } else if (!before?.isConnected) tell("replaced");
  };

  const watch = (former: HTMLElement | null, next: HTMLElement | null) => {
    if (typeof ResizeObserver === "undefined") return;
    sizes ??= new ResizeObserver(settle);
    if (former) sizes.unobserve(former);
    if (next) sizes.observe(next);
  };

  return {
    listen(next: Tell) {
      tell = next;
    },
    /** For the element that scrolls. */
    viewportRef(element: HTMLElement | null) {
      watch(viewport, element);
      viewport?.removeEventListener("scroll", settle);
      viewport = element;
      places = [];
      element?.addEventListener("scroll", settle, { passive: true });
    },
    /** For the element around the messages. Its lower margin is the room for an answer. */
    columnRef(element: HTMLElement | null) {
      watch(column, element);
      changes?.disconnect();
      column = element;
      space = 0;
      if (!element) return;
      lastQuestion = all(QUESTIONS).at(-1);
      changes ??= new MutationObserver(read);
      changes.observe(element, { childList: true, subtree: true });
    },
    /** Whether the end is kept in view, and no place in the middle. */
    follow(next: boolean) {
      follows = next;
      if (viewport?.clientHeight) remember(viewport);
    },
    find: (id: string) => all("[data-message-id]").find(({ dataset }) => dataset.messageId === id),
    last: () => all(MESSAGES).at(-1),
    /** Goes to a place and keeps to it. */
    async go(next: ConversationRide) {
      const view = viewport;
      if (!next.to || !view?.clientHeight) {
        next.done?.(false);
        return;
      }
      ride = next;
      pinned = next.isTurn ? next.to : null;
      pinnedAt = Math.min(GAP, view.clientHeight * SHARE - next.to.offsetHeight);
      fill(view);
      const arrived = await scrollToElement(next.to, {
        ...next.options,
        within: view,
        offset: pinned ? pinnedAt - GAP : 0,
      });
      if (ride === next) {
        ride = null;
        if (!arrived) pinned = null;
        fill(view);
        remember(view);
        // It may not be drawn yet, and then something below it was noted. But this is what somebody came for.
        if (arrived && !pinned) places = [[next.to, topOf(view, next.to)]];
      }
      next.done?.(arrived);
    },
    /** Lets go of the place. */
    release() {
      pinned = null;
      if (!ride || !viewport || !column) return;
      ride = null;
      const { scrollTop, scrollHeight, clientHeight } = viewport;
      // Whatever still glides there stops. In Firefox only for a place other than the one that the page
      // last heard of, so it is a pixel on.
      const step = scrollHeight - clientHeight - scrollTop < 1 ? -1 : 1;
      viewport.scrollTo({ top: scrollTop + step, behavior: "instant" });
      const offset = topOf(viewport, column) - GAP;
      void scrollToElement(column, { within: viewport, offset, smooth: false });
    },
  };
}
