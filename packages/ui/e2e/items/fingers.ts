import type { Page } from "@playwright/test";

/** One finger on the glass, in the page's pixels. Of several fingers each has an `id`: 0, 1. */
export interface Finger {
  x: number;
  y: number;
  id?: number;
}

/**
 * `touchStart` and `touchMove` name every finger that is down. `touchEnd` lifts those that it names, and all
 * of them with an empty list. With `touchStart` a second list says where the fingers go at once: a swipe has begun
 * long before a slow machine has answered, and what waits for a finger to rest would take the time in between for that.
 */
export type Touch = (
  type: "touchStart" | "touchMove" | "touchEnd",
  fingers: Finger[],
  next?: Finger[],
) => Promise<void>;

/** What Playwright has of an engine inside. Its own tap goes this way too. */
interface Inside {
  delegate: Record<
    "_session" | "_pageProxySession",
    { send(method: string, params: object): Promise<unknown> }
  >;
}

/** What the page notes of a gesture, for the functions below that run in it. */
interface Seen {
  last?: Event;
  /** Where each finger came down, and which ways `touch-action` left to the browser there. */
  starts: { element: Element | null; ways: string[] }[];
  /** The fingers that are down, as the last event had them. */
  down: Map<number, TouchList[number]>;
  /** The pointer of the finger that came down before all others. */
  first?: number;
  /** The browser has taken the touch for itself. */
  taken: boolean;
  /** Tells the page of fingers that the browser has taken: it still hears of them, but can't hold them any more. */
  tell(type: "touchmove" | "touchend", fingers: Finger[]): void;
  /** The box that goes along with the finger, and its snapping, which waits until the finger is lifted. */
  box?: { element: Element; snap: string; priority: string };
}

/**
 * Puts fingers on the page's glass, in a context with `hasTouch`. The engine itself makes the events of them, finds
 * what lies under them and holds on to it, as it does for a true finger: in every browser.
 *
 * What the browser then does with a finger is another matter. Chromium scrolls by itself. Firefox and WebKit scroll
 * in a part that a test can't reach, so there this does what a phone does: once a finger has gone 10 px, and
 * `touch-action` leaves that way to the browser, and nobody has called `preventDefault()`, the page gets a
 * `pointercancel`, and the box under the finger goes along with it. It doesn't roll on after the finger, enlarge the
 * page, or select text, and a finger that rests opens no menu of the browser's.
 */
export async function fingersOn(page: Page): Promise<Touch> {
  const engine = page.context().browser()?.browserType().name();
  if (engine === "chromium") {
    const session = await page.context().newCDPSession(page);
    const send = (type: string, touchPoints: Finger[]) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints } as never);
    return async (type, fingers, next) => {
      await Promise.all([send(type, fingers), ...(next ? [send("touchMove", next)] : [])]);
    };
  }

  const { _connection: connection } = page as unknown as {
    _connection?: { toImpl?: (of: Page) => Inside | undefined };
  };
  const inside = connection?.toImpl?.(page)?.delegate;
  const session = engine === "webkit" ? inside?._pageProxySession : inside?._session;
  if (!session)
    throw new Error("Playwright has changed inside: fingers.ts needs a new way to touch.");
  const send = async (type: string, fingers: Finger[]) => {
    // Firefox counts the fingers by their place in the list, WebKit takes whole pixels.
    if (engine === "firefox") {
      const touchPoints: { x: number; y: number }[] = [];
      for (const [at, { x, y, id = at }] of fingers.entries()) {
        // One that was lifted before keeps its place in the list, and Firefox passes it over.
        while (touchPoints.length < id) touchPoints.push({ x, y });
        touchPoints.push({ x, y });
      }
      await session.send("Page.dispatchTouchEvent", { type, touchPoints, modifiers: 0 });
    } else {
      const touchPoints = fingers.map(({ x, y, id = 0 }) => ({
        ...{ x: Math.round(x), y: Math.round(y), id },
      }));
      await session.send("Input.dispatchTouchEvent", { type, touchPoints });
    }
  };

  let down: Finger[] = [];
  let from: Finger[] = [];
  /** The browser has taken the touch for itself. */
  let taken = false;
  const idOf = (finger: Finger, at: number) => finger.id ?? at;
  const move = async (fingers: Finger[], ...before: Promise<void>[]) => {
    const last = down;
    down = fingers;
    if (!taken) {
      await Promise.all([...before, send("touchMove", fingers)]);
      taken = await page.evaluate(isTaken, { from, to: fingers });
      if (taken) await send("touchCancel", fingers);
    }
    if (taken) await page.evaluate(goAlong, { from, before: last, to: fingers });
  };
  return async (type, fingers, next) => {
    if (type === "touchStart") {
      if (down.length === 0) taken = false;
      await page.evaluate(watch, fingers);
      const isNew = (finger: Finger, at: number) => !down.map(idOf).includes(idOf(finger, at));
      // Firefox counts by the place in the list, so it needs them all.
      const named = engine === "firefox" ? fingers : fingers.filter(isNew);
      down = fingers;
      from = fingers;
      const began = taken ? undefined : send(type, named);
      if (next) await move(next, ...(began ? [began] : []));
      else await began;
    } else if (type === "touchMove") {
      await move(fingers);
    } else {
      const lifted = fingers.length > 0 ? fingers.map(idOf) : down.map(idOf);
      const [up, stay] = [true, false].map((is) =>
        down.filter((finger, at) => lifted.includes(idOf(finger, at)) === is),
      ) as [Finger[], Finger[]];
      if (engine === "firefox" && stay.length > 0 && !lifted.includes(0)) {
        throw new Error(
          "Firefox counts from the first finger, so that one has to be lifted first.",
        );
      }
      if (!taken) await send(type, up);
      down = stay;
      from = stay;
      if (stay.length === 0) await page.evaluate(letGo);
    }
  };
}

/** Notes in the page what is under the fingers, by the rules of Pointer Events, and what becomes of the events. */
function watch(all: Finger[]) {
  const page = window as unknown as { fingers?: Seen };
  if (!page.fingers) {
    const seen: Seen = {
      starts: [],
      down: new Map(),
      taken: false,
      tell(type, fingers) {
        const target = seen.starts[0]?.element ?? document.body;
        const touches = fingers.map(({ x, y, id }, at) => ({
          ...{ identifier: id ?? at, target, clientX: x, clientY: y },
          ...{ pageX: x + scrollX, pageY: y + scrollY },
        }));
        // By hand, as WebKit makes no `Touch` for a script.
        const event = new Event(type, { bubbles: true, composed: true });
        const lists = { touches, targetTouches: touches, changedTouches: touches };
        for (const [name, value] of Object.entries(lists)) {
          Object.defineProperty(event, name, { value });
        }
        target.dispatchEvent(event);
      },
    };
    page.fingers = seen;
    const listen = { capture: true, passive: true };
    for (const type of ["touchstart", "touchmove"]) {
      window.addEventListener(
        type,
        (event) => {
          seen.last = event;
        },
        listen,
      );
    }
    // WebKit is told of the fingers that change alone, and so its lists lack those that rest.
    const complete = (event: TouchEvent) => {
      if (!event.isTrusted) return;
      for (const touch of event.changedTouches) {
        if (/start|move/.test(event.type)) seen.down.set(touch.identifier, touch);
        else seen.down.delete(touch.identifier);
      }
      if (event.touches.length >= seen.down.size) return;
      Object.defineProperty(event, "touches", { value: [...seen.down.values()] });
    };
    for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"] as const) {
      window.addEventListener(type, complete, listen);
    }
    // And it takes the first one that it is told of for the first one that came down.
    const rank = (event: PointerEvent) => {
      if (event.type === "pointerdown" && seen.down.size === 0) seen.first = event.pointerId;
      if (event.pointerType !== "touch" || event.pointerId === seen.first) return;
      if (event.isPrimary) Object.defineProperty(event, "isPrimary", { value: false });
    };
    for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const) {
      window.addEventListener(type, rank, listen);
    }
    // The protocols can only call a touch off as a whole. A phone ends the pointer alone.
    const off = (event: Event) => {
      if (seen.taken) event.stopImmediatePropagation();
    };
    window.addEventListener("touchcancel", off, listen);
    // Nor has a box come to rest that a finger holds.
    const held = (event: Event) => {
      const box = event.target === document ? document.scrollingElement : event.target;
      if (event.isTrusted && box === seen.box?.element) event.stopImmediatePropagation();
    };
    window.addEventListener("scrollend", held, listen);
  }
  const { starts } = page.fingers;
  const every = ["pan-x", "pan-y", "pinch-zoom"];
  // Those that were down already have their place.
  if (all.length === 1) {
    starts.length = 0;
    page.fingers.taken = false;
  }
  for (const { x, y } of all.slice(starts.length)) {
    const element = document.elementFromPoint(x, y);
    const path: Element[] = [];
    for (let one = element; one; one = one.parentElement) path.unshift(one);
    let ways = every;
    for (const one of path) {
      const { display, overflowX, overflowY, touchAction } = getComputedStyle(one);
      // What is said around a box that scrolls doesn't count inside it.
      if (/auto|scroll/.test(overflowX + overflowY)) ways = every;
      const words = display === "inline" && !one.matches("img, video, canvas, svg, svg *, iframe");
      if (words || /auto|manipulation/.test(touchAction)) continue;
      ways = ways.filter((way) => touchAction.split(" ").includes(way));
    }
    starts.push({ element, ways });
  }
}

/** Whether the browser takes a movement for itself. */
function isTaken({ from, to }: { from: Finger[]; to: Finger[] }): boolean {
  const { fingers } = window as unknown as { fingers: Seen };
  if (fingers.last?.defaultPrevented) return false;
  const middle = (all: Finger[], side: "x" | "y") =>
    all.reduce((sum, finger) => sum + finger[side], 0) / all.length;
  const apart = ([a, b]: Finger[]) => (a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0);
  const [x, y] = [middle(to, "x") - middle(from, "x"), middle(to, "y") - middle(from, "y")];
  const may = (way: string) => fingers.starts.every(({ ways }) => ways.includes(way));
  fingers.taken =
    (Math.abs(apart(to) - apart(from)) > 10 && may("pinch-zoom")) ||
    (Math.hypot(x, y) > 10 && may(Math.abs(x) > Math.abs(y) ? "pan-x" : "pan-y"));
  return fingers.taken;
}

/** Scrolls what lies under the finger: the nearest box that has room that way, and then always the same one. */
function goAlong({ from, before, to }: Record<"from" | "before" | "to", Finger[]>) {
  const { fingers } = window as unknown as { fingers: Seen };
  const [start, last, now] = [from[0], before[0], to[0]];
  if (!start || !last || !now) return;
  fingers.tell("touchmove", to);
  const [left, top] = [last.x - now.x, last.y - now.y];
  if (!fingers.box) {
    const sideways = Math.abs(now.x - start.x) > Math.abs(now.y - start.y);
    const root = document.scrollingElement ?? document.documentElement;
    const hasRoom = (element: Element) => {
      const style = getComputedStyle(element);
      let overflow = sideways ? style.overflowX : style.overflowY;
      if (element === root) {
        // The body's counts for the page if the root says nothing.
        const body = getComputedStyle(document.body);
        if (overflow === "visible") overflow = sideways ? body.overflowX : body.overflowY;
        if (/hidden|clip/.test(overflow)) return false;
      } else if (!/auto|scroll/.test(overflow)) return false;
      if (!sideways) {
        const { scrollTop, scrollHeight, clientHeight } = element;
        return top < 0 ? scrollTop > 0 : scrollTop + clientHeight < scrollHeight - 1;
      }
      const { scrollLeft, scrollWidth, clientWidth } = element;
      const back = style.direction === "rtl" ? left > 0 : left < 0;
      const at = Math.abs(scrollLeft);
      return back ? at > 0 : at + clientWidth < scrollWidth - 1;
    };
    let element = fingers.starts[0]?.element ?? null;
    while (element && element !== root && !hasRoom(element)) {
      const style = getComputedStyle(element);
      const past = sideways ? style.overscrollBehaviorX : style.overscrollBehaviorY;
      if (past !== "auto" && /auto|scroll/.test(style.overflowX + style.overflowY)) return;
      element = element.parentElement;
    }
    if (!element || !hasRoom(element)) return;
    const { style } = element as HTMLElement;
    const snap = style.getPropertyValue("scroll-snap-type");
    fingers.box = { element, snap, priority: style.getPropertyPriority("scroll-snap-type") };
    style.setProperty("scroll-snap-type", "none", "important");
  }
  fingers.box.element.scrollBy({ left, top, behavior: "instant" });
}

/** The last finger is lifted: the box may snap, and then it has come to rest. */
async function letGo() {
  const { fingers } = window as unknown as { fingers: Seen };
  if (fingers.taken) fingers.tell("touchend", []);
  if (!fingers.box) return;
  const { element, snap, priority } = fingers.box;
  (element as HTMLElement).style.setProperty("scroll-snap-type", snap, priority);
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  fingers.box = undefined;
  const isPage = element === document.scrollingElement;
  (isPage ? document : element).dispatchEvent(new Event("scrollend", { bubbles: isPage }));
}
