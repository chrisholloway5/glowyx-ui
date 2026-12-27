import { expect, type Page, test } from "@playwright/test";
import { loadLibrary } from "../../../../scripts/items/library.ts";
import { onlyPieces } from "../../../../scripts/items/only.ts";
import { componentGroups, loadGroups, type Token } from "../../../../scripts/theme/tokens.ts";
import { pagesOf } from "../pieces/list.js";
import { needsReact19 } from "../pieces/needs-react-19.js";
import { onReact18 } from "../react.js";
import { fixture } from "../support.js";
import { openPiece } from "./page.js";

/**
 * Each variable of space, size, corner and line, set at the root: a component's own changes that
 * component and nothing else, and one that several share changes what its name says. What isn't in the
 * fixture is looked at on the pages of its own examples and variants. Each variable of a component has to
 * change the parts that its entry names, in what it is called after: a "radius" a corner, a "gap" the space
 * between two parts. That something near them moves along isn't enough.
 */

const everywhere = { tag: "@engines" };
const still =
  "*,*::before,*::after{transition-property:none!important;animation-play-state:paused!important}";
const openPage = fixture("../items/component-variables.fixture", still);

/** What opens over the page, and is drawn alone. */
const overIt = new Set([
  ...["select", "combobox", "toast", "dialog", "drawer", "popover", "preview-card", "tooltip"],
  "menu",
]);
/** What stands in the fixture and has variables of its own. */
const together = new Set([
  ...overIt,
  ...["button", "checkbox", "field", "field-trigger", "form", "input", "label", "number-field"],
  ...["radio-group", "slider", "switch", "textarea", "toggle", "toggle-group", "avatar", "badge"],
  ...["card", "kbd", "table", "accordion", "breadcrumbs", "pagination", "tabs", "scroll-area"],
  ...[
    "separator",
    "alert",
    "progress",
    "skeleton",
    "spinner",
    "gradient-text",
    "aurora",
    "sidenote",
  ],
]);
/** What is made of another piece, and takes its variables too. */
const follows: Readonly<Record<string, readonly string[]>> = {
  button: ["pagination"],
  label: ["field"],
  toggle: ["toggle-group"],
};

/** A value that no piece has by itself. */
function sample({ name, type }: Token): string {
  if (type === "color") return "rgb(1, 2, 3)";
  if (type === "radius") return "3.5px";
  if (type === "shadow") return "0 0 0 5px rgb(1, 2, 3)";
  if (type === "time") return "9s";
  if (type === "keyword") return "wait";
  if (name.endsWith("lines")) return "6";
  if (type === "number") return name.endsWith("weight") ? "900" : "0.7";
  if (/line|ring|offset|grid/.test(name)) return "5px";
  return "37px";
}

interface Change {
  /** The pieces of the fixture that look another way, by name. */
  pieces: string[];
  /** The parts that change in what the name says: by `data-slot`, or "slot>tag" for one without. */
  parts: string[];
}
type Watched = typeof globalThis & {
  changesBy: (name: string, value: string, says: string, everywhere: boolean) => Change;
};

/** Keeps what every element looks like, and says later what looks another way, and where. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const properties = [
      "width height min-width min-height max-width max-height top right bottom left cursor",
      "padding-top padding-right padding-bottom padding-left row-gap column-gap",
      "margin-top margin-right margin-bottom margin-left font-size font-weight line-height",
      "border-top-width border-right-width border-bottom-width border-left-width",
      "border-top-left-radius border-bottom-right-radius border-top-color border-bottom-color",
      "color background-color background-image background-size mask-image fill stroke stroke-width fill-opacity",
      "text-decoration-color text-decoration-thickness text-underline-offset",
      "flood-color box-shadow opacity filter animation-duration transition-duration",
      "--tw-ring-offset-width -webkit-text-stroke-width translate",
    ].flatMap((names) => names.split(" "));
    const pieceOf = (element: Element) =>
      element.closest("[data-piece]")?.getAttribute("data-piece") ?? "over the page";
    const partOf = (element: Element) =>
      element.getAttribute("data-slot") ??
      `${element.closest("[data-slot]")?.getAttribute("data-slot") ?? ""}>${element.localName}`;
    const elements = [...document.body.querySelectorAll("*:not(script,style)")];
    // What isn't drawn before or after an element takes most of the time, and nobody sees it change.
    const drawn = elements.map((element) => [
      undefined,
      ...["::before", "::after"].filter(
        (part) => !["none", "normal"].includes(getComputedStyle(element, part).content),
      ),
      ...(element.getAttribute("class")?.includes("first-letter:") ? ["::first-letter"] : []),
    ]);
    const look = () =>
      elements.map((element, i) =>
        (drawn[i] ?? []).flatMap((part) => {
          const style = getComputedStyle(element, part);
          return properties.map((name) => style.getPropertyValue(name));
        }),
      );
    const before = look();
    const sheet = document.head.appendChild(document.createElement("style"));
    (globalThis as Watched).changesBy = (name, value, says, everywhere) => {
      const at = everywhere ? "*" : ":root";
      sheet.textContent = `${at}{${name}:${value}${everywhere ? "!important" : ""}}`;
      const after = look();
      sheet.textContent = "";
      const pieces = new Set<string>();
      const parts = new Set<string>();
      const meant = new RegExp(says);
      for (const [i, element] of elements.entries()) {
        for (const [at, now] of (after[i] ?? []).entries()) {
          if (now === before[i]?.[at]) continue;
          pieces.add(pieceOf(element));
          if (meant.test(properties[at % properties.length] as string)) parts.add(partOf(element));
        }
      }
      return { pieces: [...pieces].sort(), parts: [...parts] };
    };
  });

/** What has to change for the last word of a name to be true. Other names say it in words of their own. */
const meant: Readonly<Record<string, RegExp>> = {
  radius: /radius$/,
  pad: /^(padding|margin|top|right|bottom|left)/,
  gap: /^(row-gap|column-gap|padding|margin|width)/,
  indent: /^(padding|margin|width|left|right)/,
  height: /^((max-|min-)?height|mask-image)$/,
  width: /^((max-|min-)?width|mask-image)$/,
  size: /^((max-|min-)?(width|height)|mask-image)$/,
  fill: /^(color|background|border-.*-color|text-decoration-color|fill|stroke|box-shadow)/,
  shadow: /^(box-shadow|filter)$/,
  line: /^(border-.*-width|(-webkit-text-)?stroke-width|width|height|box-shadow|text-decoration-thickness|background-size|mask-image)$/,
  offset: /offset$|^padding-bottom$/,
  distance: /^translate$/,
  duration: /duration$/,
};
/** A name may say at which size it counts, after that: "button-height-sm". */
const saysOf = ({ name }: Token) =>
  (
    meant[
      name
        .replace(/-(xs|sm|md|lg|xl)$/, "")
        .split("-")
        .at(-1) ?? ""
    ] ?? /./
  ).source;

/** `everywhere`: also below an example that gives the variable a value itself. */
const changesBy = (page: Page, token: Token, everywhere = false) =>
  page.evaluate(
    ([name, value, says, everywhere]) =>
      (globalThis as Watched).changesBy(name, value, says, everywhere),
    [`--${token.name}`, sample(token), saysOf(token), everywhere] as const,
  );
const changedBy = async (page: Page, token: Token) => (await changesBy(page, token)).pieces;

async function show(page: Page, id: string) {
  await page.evaluate(
    (id) => (globalThis as unknown as { show: (id: string) => void }).show(id),
    id,
  );
  await expect(page.locator(`[data-slot=${id}-content],[data-slot=toast]`).first()).toBeVisible();
}

const library = await loadLibrary();
const { items } = library;
const own = componentGroups(items);

test(
  "a component's variable changes that component and nothing else",
  everywhere,
  async ({ page }) => {
    await openPage(page);
    await watch(page);
    for (const { id, tokens } of own.filter(({ id }) => together.has(id))) {
      for (const token of tokens) {
        const expected = overIt.has(id) ? [] : [id, ...(follows[id] ?? [])];
        const changed = await changedBy(page, token);
        const others = changed.filter((piece) => !expected.includes(piece));
        expect.soft(others, `--${token.name} changes others`).toEqual([]);
        if (!overIt.has(id)) expect.soft(changed, `--${token.name}`).toContain(id);
      }
    }
  },
);

for (const { id, tokens } of own.filter(({ id }) => overIt.has(id))) {
  test(`the variables of what opens over the page change it: ${id}`, async ({ page }) => {
    await openPage(page);
    await show(page, id);
    await watch(page);
    for (const token of tokens) {
      const { pieces, parts } = await changesBy(page, token);
      expect.soft(pieces, `--${token.name}`).toEqual(["over the page"]);
      expect
        .soft(parts, `--${token.name}`)
        .toEqual(expect.arrayContaining([...(token.parts ?? [])]));
    }
  });
}

const press = async (page: Page) => {
  const trigger = page.locator("[aria-haspopup]").first();
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
};
/** Stays over its first trigger until it is there. */
const hover = (slot: string) => async (page: Page) => {
  await page.locator(`[data-slot=${slot}-trigger]`).first().hover();
  await expect(page.locator(`[data-slot=${slot}-content]`)).toBeVisible();
};
/** Holds the mouse down over a plot, half way through a drag. */
const drag = async (page: Page) => {
  const box = await page.locator("[data-slot$=-plot]").first().boundingBox();
  if (!box) throw new Error("There is no plot to drag over.");
  const at = (share: number) => [box.x + box.width * share, box.y + box.height * share] as const;
  await page.mouse.move(...at(0.3));
  await page.mouse.down();
  await page.mouse.move(...at(0.7), { steps: 4 });
  await expect(page.locator("[data-slot=chart-zoom-box]")).toBeVisible();
};
/** Puts what comes and goes back to where it begins. */
const begin = (what: string) => (page: Page) =>
  page.evaluate((what) => {
    for (const element of document.querySelectorAll(what))
      element.setAttribute("data-starting-style", "");
  }, what);
/** What is there only after a press or a word: the example, and how it opens. */
const opens: Readonly<
  Record<string, readonly [show: string, open: (page: Page) => Promise<void>]>
> = {
  // Where there is room it is a menu, whose variables are Menu's.
  "action-sheet": [
    "action-sheet-basic",
    async (page) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await press(page);
    },
  ],
  "alert-dialog": ["alert-dialog-basic", press],
  "anchored-toast": [
    "anchored-toast-basic",
    async (page) => {
      // It goes by itself after a moment, and a slow machine takes longer to look at it.
      await page.clock.install();
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 5000));
      await page.getByRole("button").first().click();
      await page.clock.runFor(300);
      await expect(page.locator("[data-slot=anchored-toast]")).toBeVisible();
    },
  ],
  "avatar-group": ["avatar-group-basic", press],
  autocomplete: ["autocomplete-basic", (page) => page.getByRole("combobox").fill("B")],
  "bottom-sheet": ["bottom-sheet-basic", press],
  "chart-zoom": ["chart-zoom-select", drag],
  "command-palette": ["command-palette-basic", press],
  "confirm-popover": ["confirm-popover-basic", press],
  "data-table-filters": ["data-table-filters-buttons", press],
  "date-filter": ["date-filter-table", press],
  "drawer-layout": ["drawer-layout-bar", press],
  "enter-exit": ["enter-exit-message", begin("[data-glowyx-enter-exit]")],
  "expanding-card": [
    "expanding-card-product",
    async (page) => {
      await page.locator("[data-slot=expanding-card-trigger]").first().click();
      await expect(page.locator("[data-slot=expanding-card-content]")).toBeVisible();
    },
  ],
  "floating-reactions": [
    "floating-reactions-article",
    async (page) => {
      await page.getByRole("button").first().click();
      await expect(page.locator("[data-floating-reactions-one]")).toBeAttached();
    },
  ],
  footnotes: [
    "footnotes-article",
    async (page) => {
      await page.locator("[data-slot=footnote-ref]").first().click();
      await expect(page.locator("[data-slot=footnote-preview-text]")).toBeVisible();
    },
  ],
  "hover-card": ["hover-card-basic", hover("hover-card")],
  // It glides from one item to the next.
  "hover-highlight": [
    "hover-highlight-navigation",
    async (page) => {
      await page.getByRole("link").first().hover();
      await page.getByRole("link").last().hover();
      await expect(page.locator("[data-hover-highlight-pane][data-glide]")).toBeAttached();
    },
  ],
  lightbox: [
    "lightbox-mixed",
    (page) => page.locator("[data-slot=lightbox-trigger]").first().click(),
  ],
  "link-overlay": [
    "link-overlay-card",
    (page) =>
      page
        .locator("[data-link-area]")
        .first()
        .hover({ position: { x: 5, y: 5 } }),
  ],
  "mentions-input": [
    "mentions-input-basic",
    (page) => page.getByRole("textbox").pressSequentially(" @"),
  ],
  "mobile-nav": ["mobile-nav-basic", press],
  "model-picker": ["model-picker-basic", press],
  "resizable-panels": [
    "resizable-panels-basic",
    (page) => page.locator("[data-slot=resizable-handle]").first().hover(),
  ],
  "setup-checklist": ["setup-checklist-floating", press],
  // The keys go to the first action at once.
  "speed-dial": ["speed-dial-basic", (page) => page.locator("[aria-haspopup]").press("Enter")],
  "task-tray": ["task-tray-uploads", (page) => page.getByRole("button").first().click()],
  "tool-picker": ["tool-picker-basic", press],
  "time-zone-select": ["variants", (page) => page.getByRole("combobox").first().click()],
  tour: [
    "tour-basic",
    async (page) => {
      await page.getByRole("button").last().click();
      await expect(page.locator("[data-slot=tour-content]")).toBeVisible();
    },
  ],
  "tree-select": ["tree-select-basic", (page) => page.getByRole("combobox").click()],
  truncate: [
    "truncate-file-names",
    async (page) => {
      await page.locator("[data-slot=truncate]").first().hover();
      await expect(page.locator("[data-slot=tooltip-content]")).toBeVisible();
    },
  ],
  "user-menu": ["user-menu-basic", press],
  "view-swap": ["view-swap-choice", begin("[data-view-swap-panel]")],
  "voice-picker": ["voice-picker-basic", press],
  "workspace-switcher": ["workspace-switcher-basic", press],
};

/** Another piece whose pages show what its own don't: the band of a range, and the days of a month. */
const alsoOn: Readonly<Record<string, string>> = {
  calendar: "range-calendar",
  "event-calendar": "event-calendar-month",
};

const only = onlyPieces();
for (const { id, tokens } of own) {
  if (overIt.has(id) || only?.has(id) === false) continue;
  const pages = [alsoOn[id], id]
    .flatMap((name) => items.filter((item) => item.id === name).flatMap(pagesOf))
    // The example of Form with an action of React's is one for React 19, and draws nothing with 18.
    .filter((page) => !onReact18 || !needsReact19(library, page));
  test(`the variables of its own do to ${id} what they are called`, async ({ page }) => {
    const [show, open] = opens[id] ?? [];
    let left = tokens.flatMap((token) => (token.parts ?? [id]).map((part) => ({ token, part })));
    // The table of variants first: it has the most to change.
    for (const each of [...pages.reverse(), ...(show ? [{ id, show }] : [])]) {
      if (left.length === 0) break;
      await openPiece(page, each);
      await page.addStyleTag({ content: still });
      if (each.show === show) await open?.(page);
      await watch(page);
      const changed = new Map<Token, readonly string[]>();
      for (const token of new Set(left.map(({ token }) => token))) {
        changed.set(token, (await changesBy(page, token, true)).parts);
      }
      left = left.filter(({ token, part }) => !changed.get(token)?.includes(part));
    }
    expect(left.map(({ token, part }) => `--${token.name} does nothing to ${part}`)).toEqual([]);
  });
}

const roles = loadGroups()
  .filter(({ id }) => id === "layout" || id === "chart-shapes")
  .flatMap(({ tokens }) => tokens);
/** The size of a control and what it holds, of which a field and a button read their own. */
const reach: Readonly<Record<string, readonly string[]>> = {
  "glowyx-control-md": ["button", "input", "field-trigger", "number-field", "pagination", "toggle"],
  "glowyx-radius-control": ["button", "pagination", "toggle", "tabs"],
  "glowyx-radius-field": ["input", "textarea", "field-trigger", "number-field"],
  "glowyx-radius-card": ["card"],
  "glowyx-radius-media": ["image"],
  "glowyx-radius-mark": ["checkbox", "kbd"],
  "glowyx-radius-chip": ["badge"],
  "glowyx-line": ["button", "input", "card", "checkbox", "badge", "separator", "accordion"],
  "glowyx-width-page": ["container"],
  "glowyx-gap-group": ["form"],
  "glowyx-chart-line-width": ["line-chart", "area-chart"],
  "glowyx-chart-area-strength": ["area-chart"],
  "glowyx-chart-dot-size": ["line-chart"],
  "glowyx-chart-bar-radius": ["bar-chart"],
  "glowyx-chart-grid-line": ["line-chart", "bar-chart", "area-chart"],
  "glowyx-chart-axis-text": ["line-chart", "bar-chart", "area-chart"],
};

test("a variable that several share reaches each of them", everywhere, async ({ page }) => {
  await openPage(page);
  await watch(page);
  for (const [name, expected] of Object.entries(reach)) {
    const token = roles.find((each) => each.name === name) as Token;
    const changed = await changedBy(page, token);
    expect.soft(changed, `--${name}`).toEqual(expect.arrayContaining([...expected]));
  }
});

const set = (page: Page, css: string) => page.addStyleTag({ content: `:root{${css}}` });

test("without a radius nothing is round but what has to be", async ({ page }) => {
  await openPage(page);
  await set(page, "--radius:0rem;--glowyx-avatar-radius:0px;--glowyx-scroll-area-thumb-radius:0px");
  const round = await page.evaluate(() =>
    [...document.querySelectorAll("[data-piece] *")]
      .filter((element) => getComputedStyle(element).borderTopLeftRadius !== "0px")
      .map((element) => element.closest("[data-piece]")?.getAttribute("data-piece")),
  );
  // A circle says that only one can be chosen, a dot is where a value lies, light has no corners, and a
  // number in a circle calls a note.
  const marks = ["area-chart", "aurora", "line-chart", "radio-group", "sidenote"];
  expect([...new Set(round)].sort()).toEqual(marks);
});

test("controls grow with the text of the page", async ({ page }) => {
  await openPage(page);
  const heights = () =>
    page
      .locator("[data-piece=button] button, [data-piece=input] input")
      .evaluateAll((all) => all.map((each) => each.getBoundingClientRect().height));
  const before = await heights();
  await set(page, "font-size:32px");
  expect(await heights()).toEqual(before.map((height) => height * 2));
});

test("one line takes the hand from every button", async ({ page }) => {
  await openPage(page);
  await set(page, "--glowyx-cursor-action:default");
  const hands = await page.evaluate(() =>
    [...document.querySelectorAll("[data-piece] button")]
      .filter((element) => getComputedStyle(element).cursor === "pointer")
      .map((element) => element.outerHTML),
  );
  expect(hands).toEqual([]);
});
