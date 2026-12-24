import { expect, type Page, test } from "@playwright/test";
import { loadLibrary } from "../../../../scripts/items/library.ts";
import { componentGroups, loadGroups, type Token } from "../../../../scripts/theme/tokens.ts";
import { fixture } from "../support.js";

/**
 * Each variable of space, size, corner and line, set at the root: a component's own changes that
 * component and nothing else, and one that several share changes what its name says.
 */

const everywhere = { tag: "@engines" };
const still =
  "*,*::before,*::after{transition:none!important;animation-play-state:paused!important}";
const openPage = fixture("../items/component-variables.fixture", still);

/** What opens over the page, and is drawn alone. */
const overIt = new Set([
  ...["select", "combobox", "toast", "dialog", "drawer", "popover", "preview-card", "tooltip"],
  "menu",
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
  if (type === "radius") return "3px";
  if (type === "shadow") return "0 0 0 5px rgb(1, 2, 3)";
  if (type === "time") return "9s";
  if (type === "keyword") return "wait";
  if (type === "number") return name.endsWith("weight") ? "900" : "0.7";
  if (/line|ring|offset|grid/.test(name)) return "5px";
  return "37px";
}

/** Keeps what every element looks like, and says later which pieces look another way. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const properties = [
      ...["width", "height", "min-width", "min-height", "max-width", "max-height", "cursor"],
      ...[
        "padding-top",
        "padding-right",
        "padding-bottom",
        "padding-left",
        "row-gap",
        "column-gap",
      ],
      ...["margin-top", "margin-right", "margin-bottom", "margin-left", "font-size", "font-weight"],
      ...["border-top-width", "border-right-width", "border-bottom-width", "border-left-width"],
      ...["border-top-left-radius", "border-bottom-right-radius", "color", "background-color"],
      ...["box-shadow", "stroke-width", "fill-opacity", "opacity", "filter", "animation-duration"],
      ...["top", "right", "bottom", "left", "--tw-ring-offset-width"],
    ];
    const pieceOf = (element: Element) =>
      element.closest("[data-piece]")?.getAttribute("data-piece") ?? "over the page";
    const look = () =>
      [...document.body.querySelectorAll("*:not(script,style)")].map((element) => ({
        element,
        look: ["", "::before", "::after"]
          .map((part) => {
            const style = getComputedStyle(element, part || undefined);
            return properties.map((name) => style.getPropertyValue(name)).join(";");
          })
          .join("|"),
      }));
    const before = look();
    const { style } = document.documentElement;
    Object.assign(globalThis, {
      changedBy(name: string, value: string) {
        style.setProperty(name, value);
        const after = look();
        style.removeProperty(name);
        const changed = after.filter(({ look }, i) => look !== before[i]?.look);
        return [...new Set(changed.map(({ element }) => pieceOf(element)))].sort();
      },
    });
  });

const changedBy = (page: Page, token: Token) =>
  page.evaluate(
    ([name, value]) =>
      (globalThis as unknown as { changedBy: (n: string, v: string) => string[] }).changedBy(
        name,
        value,
      ),
    [`--${token.name}`, sample(token)] as const,
  );

async function show(page: Page, id: string) {
  await page.evaluate(
    (id) => (globalThis as unknown as { show: (id: string) => void }).show(id),
    id,
  );
  await expect(page.locator(`[data-slot=${id}-content],[data-slot=toast]`).first()).toBeVisible();
}

const { items } = await loadLibrary();
const own = componentGroups(items);

test(
  "a component's variable changes that component and nothing else",
  everywhere,
  async ({ page }) => {
    await openPage(page);
    await watch(page);
    for (const { id, tokens } of own) {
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
      expect.soft(await changedBy(page, token), `--${token.name}`).toEqual(["over the page"]);
    }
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
