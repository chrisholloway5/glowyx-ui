"use client";

import { useRef } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface UseFaviconOptions {
  /** `true` draws a dot, a number from 1 to 99 that figure, a larger one a dot. `0` and `false` draw nothing. */
  badge?: boolean | number | undefined;
  /** How much is done, from `0` to `1`, as a ring round the icon. Without it there is no ring. */
  progress?: number | undefined;
  /** The address of another icon, in place of the page's. */
  href?: string | undefined;
  /** The colour of the mark, as CSS writes it. Default: the theme's destructive for the badge, its primary for the ring. */
  color?: string | undefined;
}

const SIZE = 64;
/** Each drawing is a new address for the browser: no more than four in a second. */
const EVERY = 250;
/** What the page's links are called while ours is shown. Taken out, React couldn't find them. */
const ASIDE = "glowyx-icon-aside";

/** What the components on the page want, in the order they mounted. */
const wishes: { current: UseFaviconOptions }[] = [];
/** The page's links that are put aside, with what each was. */
const aside = new Map<HTMLLinkElement, string>();
let own: HTMLLinkElement | undefined;
let observer: MutationObserver | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let drawnAt = 0;
/** What the last drawing shows, or is about to. */
let drawn = "";
let loaded: { from: string; icon: Promise<HTMLCanvasElement | null> } | undefined;

/** What stands on the badge: a figure, "" for a dot, or `null` for no badge. */
function badgeOf({ badge }: UseFaviconOptions): string | null {
  if (typeof badge !== "number") return badge ? "" : null;
  if (!(badge >= 1)) return null;
  return badge >= 100 ? "" : String(Math.floor(badge));
}

const progressOf = ({ progress }: UseFaviconOptions) =>
  typeof progress === "number" && !Number.isNaN(progress)
    ? Math.min(1, Math.max(0, progress))
    : null;

const hasMark = (wish: UseFaviconOptions) => badgeOf(wish) !== null || progressOf(wish) !== null;

const pageLinks = () =>
  [...document.head.querySelectorAll("link")].filter(
    (link) => link !== own && (link.rel === ASIDE || link.relList.contains("icon")),
  );

/** The page's icon that is best to draw on: a drawing before a picture, a large one before a small one. */
function pageIcon(): string {
  const links = pageLinks();
  const fitting = links.filter(({ media }) => !media || window.matchMedia?.(media).matches);
  let best = 0;
  // Where browsers look when a page names none.
  let href = "/favicon.ico";
  for (const link of fitting.length > 0 ? fitting : links) {
    const isDrawing = link.type.includes("svg") || /\.svg\b|^data:image\/svg/.test(link.href);
    const size = isDrawing ? 9999 : Number.parseInt(link.getAttribute("sizes") ?? "", 10) || 32;
    if (size < best || !link.href) continue;
    best = size;
    href = link.href;
  }
  return href;
}

function canvas(): CanvasRenderingContext2D | null {
  const element = document.createElement("canvas");
  element.width = SIZE;
  element.height = SIZE;
  // It is read each time, and Chromium warns of that otherwise.
  return element.getContext("2d", { willReadFrequently: true });
}

/** Reads an icon, or gives `null` when that isn't allowed or there is none. */
function load(from: string): Promise<HTMLCanvasElement | null> {
  if (loaded?.from === from) return loaded.icon;
  const icon = new Promise<HTMLCanvasElement | null>((resolve) => {
    const image = new Image();
    // Without it a picture from another site would load, and the canvas couldn't be read any more.
    image.crossOrigin = "anonymous";
    image.onerror = () => resolve(null);
    image.onload = () => {
      const context = canvas();
      const { naturalWidth: width, naturalHeight: height } = image;
      const scale = SIZE / Math.max(width, height);
      const [w, h] = width && height ? [width * scale, height * scale] : [SIZE, SIZE];
      context?.drawImage(image, (SIZE - w) / 2, (SIZE - h) / 2, w, h);
      // Some browsers draw nothing for an SVG without a size.
      const isEmpty = !context?.getImageData(0, 0, SIZE, SIZE).data.some(Boolean);
      resolve(isEmpty || !context ? null : context.canvas);
    };
    image.src = from;
  });
  loaded = { from, icon };
  void icon.then((read) => read || warn(from));
  return icon;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warn(from: string) {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // Without a bundler there is no `process`, and nobody is developing.
    return;
  }
  console.warn(
    `Glowyx UI: useFavicon can't read the icon ${from.slice(0, 200)}, so it draws the first letter of the title instead. The icon has to exist, and one from another site needs that site's permission (CORS).`,
  );
}

function paint(wish: UseFaviconOptions, icon: HTMLCanvasElement | null): string | null {
  const context = canvas();
  if (!context) return null;

  const probe = document.body.appendChild(document.createElement("i"));
  const colorOf = (color: string) => {
    probe.style.color = color;
    return getComputedStyle(probe).color;
  };
  const primary = colorOf("var(--primary, #4f46e5)");
  const onPrimary = colorOf("var(--primary-foreground, #fff)");
  const ring = colorOf(wish.color ?? "var(--primary, #4f46e5)");
  const mark = colorOf(wish.color ?? "var(--destructive, #dc2626)");
  probe.remove();

  const write = (text: string, x: number, y: number, size: number) => {
    context.font = `bold ${size}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    // Digits and capitals are about 0.72 of the size high.
    context.fillText(text, x, y + size * 0.36);
  };

  const progress = progressOf(wish);
  const inset = progress === null ? 0 : 13;
  const side = SIZE - 2 * inset;
  if (icon) context.drawImage(icon, inset, inset, side, side);
  else {
    context.fillStyle = primary;
    context.strokeStyle = primary;
    // A square with round corners: its edge is a thick line with round joins.
    const corner = side / 2;
    context.lineJoin = "round";
    context.lineWidth = corner;
    const at = inset + corner / 2;
    context.strokeRect(at, at, side - corner, side - corner);
    context.fillRect(at, at, side - corner, side - corner);
    context.fillStyle = onPrimary;
    const letter = /\p{L}/u.exec(document.title)?.[0] ?? "";
    write(letter.toUpperCase(), SIZE / 2, SIZE / 2, side * 0.7);
  }

  if (progress !== null) {
    const arc = (share: number) => {
      context.beginPath();
      context.arc(SIZE / 2, SIZE / 2, 27, -Math.PI / 2, (share * 2 - 0.5) * Math.PI);
      context.stroke();
    };
    context.strokeStyle = ring;
    context.lineWidth = 10;
    context.globalAlpha = 0.3;
    arc(1);
    context.globalAlpha = 1;
    if (progress > 0) arc(progress);
  }

  const badge = badgeOf(wish);
  if (badge !== null) {
    const height = badge ? 42 : 30;
    const y = height / 2;
    const right = SIZE - y;
    const left = badge.length === 2 ? y : right - 0.1;
    const line = (width: number) => {
      context.beginPath();
      context.moveTo(left, y);
      context.lineTo(right, y);
      context.lineWidth = width;
      context.stroke();
    };
    context.lineCap = "round";
    // A gap round it, so that it stands out from an icon of its own colour.
    context.globalCompositeOperation = "destination-out";
    line(height + 10);
    context.globalCompositeOperation = "source-over";
    context.strokeStyle = mark;
    line(height);
    if (badge) {
      const [r = 0, g = 0, b = 0] = context.getImageData(right, y, 1, 1).data;
      const light =
        0.2126 * (r / 255) ** 2.2 + 0.7152 * (g / 255) ** 2.2 + 0.0722 * (b / 255) ** 2.2;
      context.fillStyle = light > 0.18 ? "#000" : "#fff";
      write(badge, (left + right) / 2, y, 38);
    }
  }
  return context.canvas.toDataURL();
}

function show(href: string) {
  if (!own) {
    own = document.createElement("link");
    own.rel = "icon";
  }
  own.href = href;
  settle();
}

/** Leaves ours as the only icon, whatever a router has added or cleared away. */
function settle() {
  for (const link of pageLinks()) {
    if (link.rel === ASIDE) continue;
    aside.set(link, link.rel);
    link.rel = ASIDE;
  }
  if (own && !own.isConnected) document.head.append(own);
}

function giveBack() {
  clearTimeout(timer);
  timer = undefined;
  observer?.disconnect();
  observer = undefined;
  drawn = "";
  own?.remove();
  own = undefined;
  for (const [link, rel] of aside) link.rel = rel;
  aside.clear();
}

/** The last component that asks for something. */
const wishNow = () =>
  wishes
    .map(({ current }) => current)
    .filter((wish) => wish.href || hasMark(wish))
    .pop();

function draw() {
  timer = undefined;
  const wish = wishNow();
  if (!wish) return;
  const from = wish.href || pageIcon();
  const progress = progressOf(wish);
  const key = JSON.stringify([
    from,
    badgeOf(wish),
    progress === null ? null : Math.round(progress * 100),
    wish.color,
  ]);
  if (key === drawn) {
    if (own) settle();
    return;
  }
  drawn = key;
  drawnAt = Date.now();
  if (!hasMark(wish)) return show(from);
  void load(from).then((icon) => {
    if (key !== drawn) return;
    const href = paint(wish, icon);
    if (href) show(href);
  });
}

function update() {
  if (!wishNow()) return giveBack();
  if (!observer) {
    observer = new MutationObserver(update);
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      attributeFilter: ["href", "rel", "media", "sizes"],
    });
  }
  // A clock that was set back must not make it wait for longer.
  const wait = Math.min(EVERY, Math.max(0, drawnAt + EVERY - Date.now()));
  timer ??= setTimeout(draw, wait);
}

/**
 * Puts a mark on the icon in the browser's tab: a dot, a number, a ring of progress, or another icon
 * altogether. It is drawn on the icon that the page has, which is back when the component leaves the
 * page. Of several components the last one that asks for something gets it.
 *
 * It is only a picture, and phones and some browsers never show it: say the same in the title, with
 * `useDocumentTitle`, or on the page.
 */
export function useFavicon(options: UseFaviconOptions): void {
  const { badge, progress, href, color } = options;
  const wish = useRef<UseFaviconOptions>({});

  useIsomorphicLayoutEffect(() => {
    wish.current = { badge, progress, href, color };
    if (wishes.includes(wish)) update();
  }, [badge, progress, href, color]);

  useIsomorphicLayoutEffect(() => {
    wishes.push(wish);
    update();
    return () => {
      wishes.splice(wishes.indexOf(wish), 1);
      update();
    };
  }, []);
}
