import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

// styles.css in a page that already has styles of its own: it draws our components, and nothing
// else on the page changes.
const open = fixture("package");

// Nothing moves, so that two looks at the same part can be compared.
test.use({ viewport: { width: 1280, height: 800 }, contextOptions: { reducedMotion: "reduce" } });

/** The app's own classes, as Tailwind 3, Bootstrap or a person might write them. */
const classes: [name: string, declarations: string][] = [
  ["hidden", "display:none"],
  ["block", "padding:8px"],
  ["flex", "display:flex;gap:4px"],
  ["container", "max-width:1100px;margin:0 auto;padding:0 20px"],
  ["table", "border-collapse:collapse;margin-bottom:16px"],
  ["text-sm", "font-size:15px"],
  ["p-4", "padding:17px"],
  ["rounded-lg", "border-radius:8px"],
  ["filter", "opacity:0.9"],
  ["transition", "transition:opacity 1s"],
  ["shadow", "box-shadow:0 1px 2px black"],
  ["sr-only", "position:absolute;left:-9999px"],
  ["absolute", "position:absolute"],
  ["left-1/2", "left:50%"],
  ["-translate-x-1/2", "transform:translateX(-50%)"],
];
const wide: typeof classes = [
  ["md:flex", "display:flex"],
  ["md:hidden", "display:none"],
  ["lg:p-8", "padding:32px"],
];

function hostStyles(): string {
  const rules = (list: typeof classes) =>
    list
      .flatMap(([name, declarations]) =>
        [name, `app-${name}`].map((each) => `.${each.replace(/[^\w-]/g, "\\$&")}{${declarations}}`),
      )
      .join("");
  return `${rules(classes)}@media (min-width:768px){${rules(wide)}}`;
}

/**
 * Everything the browser computes for each element in the part, and for its ::before and ::after,
 * but for what the theme sets on the root for the whole page: its variables and color-scheme.
 */
function computed(page: Page, testId: string) {
  return page.getByTestId(testId).evaluate((part) =>
    Array.from(part.querySelectorAll("*")).flatMap((el, i) =>
      [null, "::before", "::after"].flatMap((pseudo) => {
        const style = getComputedStyle(el, pseudo);
        const name = `${i} ${el.localName}${pseudo ?? ""}`;
        return Array.from(style)
          .filter((key) => !key.startsWith("--") && key !== "color-scheme")
          .map((key) => `${name} ${key}: ${style.getPropertyValue(key)}`);
      }),
    ),
  );
}

/**
 * The page has two sheets: ours, then the app's. Puts ours last, takes it away, or puts it in a layer
 * between the app's `base` and `utilities`.
 */
function ours(page: Page, change: "last" | "gone" | "layered") {
  return page.evaluate((to) => {
    const sheet = Array.from(document.querySelectorAll("style")).find((style) =>
      style.textContent?.includes("--primary-foreground:"),
    );
    if (!sheet) throw new Error("The page has no stylesheet of ours");
    if (to === "last") document.head.append(sheet);
    else if (to === "gone") sheet.remove();
    else sheet.textContent = `@layer base,glowyx,utilities;@layer glowyx{${sheet.textContent}}`;
  }, change);
}

/** What only one of two lists holds. */
function differences(one: string[], other: string[]) {
  const [first, second] = [new Set(one), new Set(other)];
  return [
    ...one.filter((line) => !second.has(line)).map((line) => `- ${line}`),
    ...other.filter((line) => !first.has(line)).map((line) => `+ ${line}`),
  ];
}

for (const order of ["first", "last"] as const) {
  test(`an app's own elements keep their styles when ours load ${order}`, async ({ page }) => {
    await open(page, { host: hostStyles() });
    if (order === "last") await ours(page, "last");
    await expect(page.getByTestId("host").getByRole("link", { name: "Pricing" })).toBeVisible();

    const inCard = await computed(page, "card-host");
    const renamed = await computed(page, "card-host-renamed");
    expect.soft(differences(renamed, inCard), "inside a Card").toEqual([]);

    const withOurs = await computed(page, "host");
    expect(withOurs.length).toBeGreaterThan(10_000);
    await ours(page, "gone");
    const without = await computed(page, "host");
    expect(differences(without, withOurs), "beside our components").toEqual([]);
  });
}

test("an app's own variables don't change our components", async ({ page }) => {
  await open(page);
  const before = await computed(page, "parts");
  expect(before.length).toBeGreaterThan(5_000);
  await page.addStyleTag({
    content: `:root{--spacing:8px;--text-sm:20px;--text-sm--line-height:3;--font-weight-medium:900;
      --default-transition-duration:9s;--animate-spin:none;--animate-pulse:none}`,
  });
  expect(differences(before, await computed(page, "parts"))).toEqual([]);
});

// Tailwind before 4.1 declares no `properties` layer, so ours comes after its utilities. What our
// sheet sets there, as every sheet of Tailwind's does, would undo the app's own classes.
test("an app's Tailwind 4.0 classes work on our components when ours load last", async ({
  page,
}) => {
  await open(page, {
    host: `@layer theme,base,components,utilities;
      @layer utilities{.app-dashed{--tw-border-style:dashed}.app-moved{--tw-translate-x:16px;
      translate:var(--tw-translate-x) 0}}`,
  });
  await ours(page, "last");
  const button = page.getByTestId("parts").getByRole("button", { name: "Save" });
  await button.evaluate((el) => el.classList.add("app-dashed", "app-moved"));
  await expect(button).toHaveCSS("border-style", "dashed");
  await expect(button).toHaveCSS("translate", "16px");
});

// shadcn/ui puts a data-slot on every part too, with Tailwind's class names, so our sheet takes them
// for ours. An app with Tailwind imports it into a layer before its own utilities, and those win.
test("an app's own shadcn/ui parts keep their styles when ours load in a layer", async ({
  page,
}) => {
  await open(page, {
    host: `@layer base{*{border-color:rgb(1,2,3)}}
      @layer utilities{.p-4{padding:16px}.lg\\:p-8{padding:32px}.border{border-width:1px}
      .hidden{display:none}.md\\:flex{display:flex}.app-ps-3{padding-left:12px}}`,
  });
  await ours(page, "layered");
  const styles = await page.evaluate(() => {
    const card = document.createElement("div");
    card.dataset.slot = "card";
    card.className = "hidden border p-4 md:flex lg:p-8";
    const cell = document.createElement("div");
    cell.dataset.slot = "table-cell";
    cell.className = "app-ps-3";
    document.body.append(card, cell);
    return [card, cell].map((el) => {
      const { display, padding, borderTopWidth, borderTopColor } = getComputedStyle(el);
      return [display, padding, borderTopWidth, borderTopColor].join(" ");
    });
  });
  expect(styles).toEqual(["flex 32px 1px rgb(1, 2, 3)", "block 0px 0px 0px 12px 0px rgb(1, 2, 3)"]);
  // Our own components are drawn as they are without the layer.
  const button = page.getByTestId("parts").getByRole("button", { name: "Save" });
  await expect(button).toHaveCSS("padding", "0px 20px");
  await expect(button).toHaveCSS("border-top-width", "1px");
});

test("Aurora fills its section, behind the text and out of the pointer's way", async ({ page }) => {
  await open(page);
  const aurora = page.getByTestId("aurora");
  await expect(aurora).toHaveCSS("position", "absolute");
  await expect(aurora).toHaveCSS("z-index", "-10");
  await expect(aurora).toHaveCSS("pointer-events", "none");
  await expect(aurora).toHaveCSS("overflow", "hidden");
  expect(await aurora.boundingBox()).toEqual(await page.getByTestId("lit").boundingBox());
});

test("Gradient Text paints its words, at the heading's own size", async ({ page }) => {
  await open(page);
  const heading = page.getByTestId("gradient");
  await expect(heading).toHaveCSS("background-clip", "text");
  await expect(heading).toHaveCSS("background-image", /^linear-gradient\(90deg/);
  await expect(heading).toHaveCSS("color", "rgba(0, 0, 0, 0)");
  await expect(heading).toHaveCSS("font-size", "24px");
});

// @property, which sets the initial value of Tailwind's variables, does nothing in a shadow root.
test("borders and shadows are drawn in a shadow root", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const sheet = Array.from(document.querySelectorAll("style")).find((style) =>
      style.textContent?.includes("--primary-foreground:"),
    );
    const parts = document.querySelector("[data-testid=parts]");
    if (!sheet || !parts) throw new Error("The page has no stylesheet of ours, or no parts");
    const host = document.createElement("div");
    // The page itself goes without the stylesheet, as a widget's page does.
    host.attachShadow({ mode: "open" }).append(sheet, parts.cloneNode(true));
    document.body.replaceChildren(host);
  });
  await expect(page.getByRole("button", { name: "Save" })).toHaveCSS("border", /^1px solid/);
  await expect(page.getByRole("textbox")).toHaveCSS("border", /^1px solid/);
  await expect(page.getByRole("textbox")).toHaveCSS("box-shadow", /0px 1px 2px/);
});
