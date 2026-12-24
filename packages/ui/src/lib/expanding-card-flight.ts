/**
 * The way of an Expanding Card from its place in the page to the large view, and back. It moves plain
 * elements, by the browser's own animations, so that React renders nothing meanwhile.
 *
 * What flies is taken out of the flow and changes its box, not its scale: a scaled picture would be
 * squeezed on the way, and corners with it. Each such box is empty or holds one picture, and nothing
 * around it is laid out again.
 */

type Way = "in" | "out";

export interface FlightOptions {
  /** The large view. Its first child is the empty surface it lies on. */
  popup: HTMLElement;
  /** The card in the page, if there is one. */
  card: HTMLElement | null;
  /** Seconds from one to the other. */
  duration: number;
  /** Only fades. */
  reduced: boolean;
}

export interface Flight {
  go: (way: Way, options: FlightOptions) => void;
  /** Ends it where it was going, at once. */
  land: () => void;
  /** Takes everything back, as if nothing had flown. */
  stop: () => void;
}

/** Physical sides: Left Right. Boxes on the screen are measured and set from its left edge. */
interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
  radius: string;
}

/** How long the words of the view wait, in milliseconds. */
const WAIT = 80;
const easing = "cubic-bezier(.3,.8,.2,1)";
const PARTS = "[data-expanding-card-name]";
/** What a flying element is given, and what is taken off it afterwards. */
const lifted = { position: "fixed", inset: "0 auto auto 0", margin: "0", overflow: "clip" };

const corners = (el: Element): string[] => {
  const style = getComputedStyle(el);
  return [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map((radius) => radius.split(" ")[0] || "0px");
};

/** Where an element is and how round. In a corner of the card it is as round as the card. */
function boxOf(el: Element, holder?: Element): Box {
  const { left, top, width, height } = el.getBoundingClientRect();
  const own = corners(el);
  if (holder) {
    const around = holder.getBoundingClientRect();
    const outer = corners(holder);
    const near = (a: number, b: number) => Math.abs(a - b) < 3;
    const atTop = near(top, around.top);
    const atFoot = near(top + height, around.bottom);
    const atLeft = near(left, around.left);
    const atRight = near(left + width, around.right);
    const shared = [atTop && atLeft, atTop && atRight, atFoot && atRight, atFoot && atLeft];
    shared.forEach((is, i) => {
      if (is) own[i] = outer[i] as string;
    });
  }
  return { left, top, width, height, radius: own.join(" ") };
}

/** Whether the card is where somebody would see something fly to it. */
function isInView(card: HTMLElement | null): card is HTMLElement {
  if (!card?.isConnected) return false;
  const { left, top, right, bottom, width, height } = card.getBoundingClientRect();
  const page = card.ownerDocument.documentElement;
  const across = left < page.clientWidth && right > 0;
  return width > 0 && height > 0 && across && top < page.clientHeight && bottom > 0;
}

const named = (root: Element) =>
  new Map(
    [...root.querySelectorAll<HTMLElement>(PARTS)].map((el) => [
      el.getAttribute("data-expanding-card-name"),
      el.firstElementChild as HTMLElement,
    ]),
  );

/** A picture changes its size on the way. Words would wrap anew all the time, so they only move. */
const isPicture = (part: HTMLElement) => !part.textContent?.trim();

/** Everything in the view that fades: the largest elements that hold no flying part. */
function restOf(root: Element, flying: ReadonlySet<Element>): HTMLElement[] {
  return [...root.children].flatMap((child) => {
    if (flying.has(child)) return [];
    const holds = [...flying].some((part) => child.contains(part));
    return holds ? restOf(child, flying) : [child as HTMLElement];
  });
}

export function createFlight(): Flight {
  let running: Animation[] = [];
  /** Lasts as long as the flight. The dialog waits for it before it leaves the page. */
  let clock: Animation | undefined;
  let length = 0;
  let undo: (() => void)[] = [];
  let hidden: HTMLElement | null = null;

  function clear(): void {
    for (const animation of running) animation.cancel();
    for (const back of undo.reverse()) back();
    running = [];
    undo = [];
    clock = undefined;
  }

  /** Sets styles by hand, and notes how to take them back. */
  function dress(el: HTMLElement, styles: Record<string, string>): void {
    const before = Object.keys(styles).map((name) => [name, el.style.getPropertyValue(name)]);
    for (const [name, value] of Object.entries(styles)) el.style.setProperty(name, value);
    undo.push(() => {
      for (const [name, value] of before) el.style.setProperty(name as string, value as string);
    });
  }

  function animate(
    el: HTMLElement,
    keyframes: Keyframe[],
    options: KeyframeAnimationOptions,
  ): Animation {
    const animation = el.animate(keyframes, { fill: "both", ...options });
    running.push(animation);
    return animation;
  }

  /** A copy of the card on the surface, so that the card itself seems to grow. */
  function copyCard(
    card: HTMLElement,
    surface: Element,
    box: Box,
    flying: ReadonlySet<string | null>,
  ) {
    const copy = card.cloneNode(true) as HTMLElement;
    copy.setAttribute("inert", "");
    copy.removeAttribute("data-away");
    for (const el of [copy, ...copy.querySelectorAll("*")]) {
      el.removeAttribute("id");
      // Two radio buttons of one name would take the choice from each other.
      el.removeAttribute("name");
    }
    for (const [name, part] of named(copy)) {
      if (flying.has(name)) part.style.visibility = "hidden";
    }
    Object.assign(copy.style, {
      position: "absolute",
      inset: "-1px auto auto -1px",
      margin: "0",
      width: `${box.width}px`,
      height: `${box.height}px`,
      maxWidth: "none",
      background: "none",
      borderColor: "transparent",
      boxShadow: "none",
    });
    surface.append(copy);
    undo.push(() => copy.remove());
    return copy;
  }

  function go(way: Way, { popup, card, duration, reduced }: FlightOptions): void {
    const surface = popup.firstElementChild as HTMLElement | null;
    if (!surface || typeof popup.animate !== "function") return;
    const opens = way === "in";
    const parts = named(popup);
    const all = [surface, ...parts.values()];
    // One that is turned round goes on from where it is, and needs less time.
    const turned = clock !== undefined;
    const done = turned ? Number(clock?.currentTime ?? length) / length : 1;
    const was = new Map(all.map((el) => [el, boxOf(el)]));
    const faint = new Map(
      [popup, ...popup.querySelectorAll<HTMLElement>("*")].map((el) => [
        el,
        turned ? getComputedStyle(el).opacity : "",
      ]),
    );
    clear();
    length = Math.max(1, duration * 1000 * Math.min(1, Math.max(0.35, done)));

    /** From one opacity to another, or from the one it has on the way. */
    const fade = (el: HTMLElement, options: KeyframeAnimationOptions) =>
      animate(
        el,
        [{ opacity: (faint.get(el) || (opens ? "0" : "1")) as string }, { opacity: opens ? 1 : 0 }],
        options,
      );

    if (reduced || !isInView(card)) {
      if (!opens) hidden?.removeAttribute("data-away");
      if (reduced) length = 150;
      clock = fade(popup, { duration: Math.min(length, 200), easing: "ease-out" });
      length = Math.min(length, 200);
      if (!reduced) {
        const small = { scale: "0.97" };
        const whole = { scale: "1" };
        animate(popup, opens ? [small, whole] : [whole, small], { duration: length, easing });
      }
    } else {
      const partners = named(card);
      const pictures = new Set<string | null>();
      const flying = new Set<Element>([surface]);
      const cardBox = boxOf(card);
      /** Everything is measured before anything is moved. */
      const ways: { el: HTMLElement; near: Box; far: Box; words: boolean }[] = [
        { el: surface, near: cardBox, far: boxOf(popup), words: false },
      ];
      for (const [name, el] of parts) {
        const partner = partners.get(name);
        if (!partner) continue;
        const words = !isPicture(el);
        if (!words) pictures.add(name);
        flying.add(el);
        ways.push({ el, near: boxOf(partner, card), far: boxOf(el, popup), words });
      }
      const rest = restOf(popup, flying);

      dress(popup, { overflow: "visible" });
      const timing = { duration: length, easing };
      for (const { el, near, far, words } of ways) {
        const [from, to] = opens ? [near, far] : [far, near];
        const start = (turned && was.get(el)) || from;
        if (words) {
          const shift = (box: Box) => `${box.left - far.left}px ${box.top - far.top}px`;
          animate(el, [{ translate: shift(start) }, { translate: shift(to) }], timing);
          fade(el, { duration: length * 0.5, delay: opens ? 0 : length * 0.3 });
          continue;
        }
        // Its place in the view stays free.
        const place = el.parentElement;
        if (place && el !== surface) {
          dress(place, { width: `${far.width}px`, height: `${far.height}px` });
        }
        dress(el, lifted);
        // Fixed to the window, unless something around the view makes a window of its own.
        const zero = el.getBoundingClientRect();
        const frame = (box: Box) => ({
          left: `${box.left - zero.left}px`,
          top: `${box.top - zero.top}px`,
          width: `${box.width}px`,
          height: `${box.height}px`,
          borderRadius: box.radius,
        });
        animate(el, [frame(start), frame(to)], timing);
      }
      const [near, far] = [ways[0]?.near ?? cardBox, ways[0]?.far ?? cardBox];
      const cover = (turned && was.get(surface)) || (opens ? near : far);
      for (const el of rest) {
        // Never beyond the edge of a surface that is still small.
        const at = el.getBoundingClientRect();
        const cut = ({ left, top, width, height }: Box) => ({
          clipPath: `inset(${top - at.top}px ${at.right - left - width}px ${at.bottom - top - height}px ${left - at.left}px)`,
        });
        animate(el, [cut(cover), cut(opens ? far : near)], timing);
        fade(
          el,
          opens
            ? { duration: length * 0.6, delay: Math.min(WAIT, length * 0.4), easing: "ease-out" }
            : { duration: length * 0.35, easing: "ease-out" },
        );
      }
      const copy = copyCard(card, surface, cardBox, pictures);
      animate(
        copy,
        opens ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }],
        opens
          ? { duration: length * 0.4, easing: "ease-out" }
          : { duration: length * 0.5, delay: length * 0.4 },
      );
      card.setAttribute("data-away", "");
      hidden = card;
      clock = animate(popup, [{ opacity: 1 }, { opacity: 1 }], { duration: length });
    }
    // On the way out it stays as it is at the end until the dialog has left the page.
    if (opens) clock.onfinish = clear;
  }

  return {
    go,
    land() {
      for (const animation of [...running]) animation.finish();
    },
    stop() {
      clear();
      hidden?.removeAttribute("data-away");
      hidden = null;
    },
  };
}
