/** What the front page says of the library, worked out from the lists. For server files and tests. */
import type { DrawnItem } from "../../content/item.ts";
import { categories, hasPage, isDrawn, themeSort } from "../../content/kinds.ts";
import { isReleased, onNpm } from "../../content/on-npm.ts";
import { allPages } from "../../content/pages.ts";
import { counts } from "../../lists/counts.ts";
import { items } from "../../lists/items.ts";

const there = new Set<string>(
  allPages(items)
    .filter(({ soon }) => !soon)
    .map(({ path }) => path),
);

/** Whether a page has its words already. Until then nothing on the front page leads to it. */
export const isThere = (path: string): boolean => there.has(path.replace(/[?#].*$/, ""));

/** The page of a category, or its place in the list of all until it has one. */
export function categoryHref(id: string): string {
  const own = `/docs/categories/${id}/`;
  return isThere(own) ? own : `/docs/components/#${id}`;
}

/** 1245 as "1,245". */
export const inDigits = (count: number) => count.toLocaleString("en-US");

/** A number of things, with the page that has them all. */
export interface Fact {
  count: number;
  one: string;
  several: string;
  href: string;
}

/** The families of letters. The pairings are made of them. */
export const fontCount = counts.kinds.font - counts.pairings;

/** What there is besides the components: each number is that of the page it leads to. */
export const facts: readonly Fact[] = [
  {
    count: counts.kinds.chart,
    one: "chart",
    several: "charts",
    href: categoryHref("charts"),
  },
  {
    count: counts.kinds.effect,
    one: "effect",
    several: "effects",
    href: "/docs/components/?kind=effect",
  },
  { count: counts.kinds.block, one: "section", several: "sections", href: "/docs/blocks/" },
  {
    count: counts.kinds.template,
    one: "template",
    several: "templates",
    href: "/docs/templates/",
  },
  {
    count: counts.drawings,
    one: "icon in 5 styles",
    several: "icons in 5 styles",
    href: "/docs/icons/",
  },
  { count: counts.themes.theme, one: "theme", several: "themes", href: "/docs/themes/" },
  { count: fontCount, one: "font", several: "fonts", href: "/docs/fonts/" },
  { count: counts.kinds.hook, one: "hook", several: "hooks", href: "/docs/hooks/" },
  { count: counts.variables, one: "variable", several: "variables", href: "/docs/variables/" },
];

const drawn = items.filter(isDrawn);
const published = drawn.filter(({ id }) => onNpm(id)).length;

const released = isReleased();

/** How many of the components npm has today, and how many can only be copied yet. */
export const npm = { released, published, newest: released ? drawn.length - published : 0 };

/** Six pieces of each category that say most at a glance. Those not built yet are passed over. */
const picks: Readonly<Record<string, readonly string[]>> = {
  forms: [
    "combobox",
    "color-picker",
    "slider",
    "file-upload",
    "number-field",
    "otp-field",
    "rich-text-editor",
    "choice-card",
    "segmented-control",
    "select",
    "switch",
    "button",
    "rating",
    "radio-group",
  ],
  dates: [
    "date-range-picker",
    "event-calendar",
    "time-slots",
    "availability-grid",
    "date-strip",
    "calendar",
    "date-field",
    "time-field",
    "date-presets",
    "timer",
  ],
  "data-display": [
    "data-table",
    "kanban",
    "timeline",
    "tree-view",
    "gantt",
    "org-chart",
    "stat",
    "table",
    "card",
    "file-item",
    "poll",
    "accordion",
    "avatar",
    "badge",
  ],
  media: [
    "image-compare",
    "audio-player",
    "image-cropper",
    "carousel",
    "device-frame",
    "photo-collage",
    "media-player",
    "waveform",
    "avatar-extras",
    "image-placeholder",
  ],
  navigation: [
    "navigation-menu",
    "stepper",
    "command",
    "sidebar",
    "tabs",
    "breadcrumbs",
    "pagination",
    "menubar",
    "table-of-contents",
    "bottom-nav",
  ],
  layout: [
    "bento-grid",
    "resizable-panels",
    "masonry",
    "app-shell",
    "list-detail",
    "grid",
    "stack",
    "container",
  ],
  overlays: [
    "dialog",
    "menu",
    "popover",
    "drawer",
    "hover-card",
    "tooltip",
    "context-menu",
    "alert-dialog",
  ],
  feedback: [
    "toast",
    "circular-progress",
    "empty-state",
    "alert",
    "progress",
    "result",
    "callout",
    "skeleton-layouts",
    "spinner",
  ],
  charts: [
    "line-chart",
    "donut-chart",
    "bar-chart",
    "sankey-chart",
    "heatmap",
    "radar-chart",
    "area-chart",
    "treemap",
  ],
  "text-effects": [
    "gradient-text",
    "split-flap",
    "count-up",
    "shimmer-text",
    "typewriter",
    "neon-text",
    "scramble-text",
    "split-text",
    "blur-text",
  ],
  "background-effects": [
    "aurora",
    "beams",
    "waves",
    "particles",
    "topography",
    "star-field",
    "grid-pattern",
  ],
  "interactive-effects": [
    "spotlight-card",
    "globe",
    "tilt-card",
    "dock",
    "border-beam",
    "animated-list",
    "marquee",
    "magnetic",
    "click-burst",
  ],
  icons: [
    "menu-close-icon",
    "theme-icon",
    "copy-check-icon",
    "favorite-icons",
    "play-pause-icon",
    "chevron-toggle-icon",
  ],
  ai: [
    "conversation",
    "prompt-input",
    "reasoning",
    "sources",
    "artifact",
    "voice-orb",
    "message",
    "model-mark",
  ],
  commerce: [
    "product-card",
    "cart",
    "seat-picker",
    "order-summary",
    "price",
    "payment-field-frame",
    "quantity-stepper",
    "coupon-field",
  ],
  typography: [
    "drop-cap",
    "pull-quote",
    "rich-message",
    "search-highlight",
    "font-specimen",
    "ruby-text",
    "kbd",
    "link",
    "truncate",
  ],
};

export interface WallRow {
  id: DrawnItem["category"];
  title: string;
  count: number;
  href: string;
  pieces: readonly DrawnItem[];
}

/** Across from a wide window to a phone's: six pictures, then four. */
export const ACROSS = 6;

/**
 * The wall begins with what shows itself best, and sets loud rows between quiet ones. The rest follow
 * as everywhere else.
 */
const wallOrder: readonly string[] = [
  "charts",
  "forms",
  "background-effects",
  "overlays",
  "interactive-effects",
  "data-display",
  "text-effects",
  "navigation",
  "commerce",
  "dates",
  "ai",
  "feedback",
  "icons",
  "layout",
  "media",
];
const inOrder = (id: string) => (wallOrder.includes(id) ? wallOrder.indexOf(id) : wallOrder.length);

/** Every category of drawn pieces, with the few that stand for it. */
export const wall: readonly WallRow[] = (
  Object.entries(categories) as [DrawnItem["category"], string][]
)
  .sort(([one], [other]) => inOrder(one) - inOrder(other))
  .flatMap(([id, title]) => {
    const all = drawn.filter(({ category }) => category === id);
    const wanted = picks[id];
    if (all.length === 0 || !wanted) return [];
    const chosen = wanted.flatMap((name) => all.find((item) => item.id === name) ?? []);
    const rest = all.filter((item) => !chosen.includes(item));
    const pieces = [...chosen, ...rest].slice(0, ACROSS);
    return [{ id, title, count: all.length, href: categoryHref(id), pieces }];
  });

const pages = items.filter(hasPage);

/** The first of `wanted` that exist, and others of the same sort until there are `count`. */
export function pick(
  wanted: readonly string[],
  others: readonly { id: string }[],
  count: number,
): string[] {
  const known = new Set(pages.map(({ id }) => id));
  const first = wanted.filter((id) => known.has(id));
  const rest = others.map(({ id }) => id).filter((id) => !first.includes(id));
  return [...first, ...rest].slice(0, count);
}

export const sections = items.filter(({ kind }) => kind === "block");
/** The themes for everything, but for our own, which the page wears already. */
export const themes = items.filter(
  ({ kind, id }) => kind === "theme" && id !== "theme" && themeSort(id) === "theme",
);
