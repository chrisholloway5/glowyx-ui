import { createRequire } from "node:module";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { test as withClipboard } from "../../../packages/ui/e2e/clipboard.js";

const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

/** One of every sort: a control, a field, what floats, a chart, a background, text that moves. */
const pieces = [
  "accordion",
  "aurora",
  "button",
  "combobox",
  "dialog",
  "gradient-text",
  "line-chart",
  "number-field",
  "select",
  "slider",
  "switch",
  "toast",
];

const panelOf = (page: Page) => page.getByRole("region", { name: "Playground" });
const codeOf = (page: Page) => panelOf(page).getByRole("group", { name: "Code" });
const stageOf = (page: Page) => page.locator("[data-panel-stage]");

async function open(page: Page, id: string) {
  await page.goto(`/docs/components/${id}/`);
  // The rarer controls come in files of their own.
  await page.waitForLoadState("networkidle");
}

/** Changes a control with nothing but keys. */
async function pressKeys(page: Page, control: Locator) {
  const role = await control.getAttribute("role");
  const inside = control.locator("input:not([type=color])").first();
  const chip = control.locator('button[aria-pressed="false"]').first();
  if (role === "switch") return control.press("Space");
  if (role === "combobox") {
    await control.press("Enter");
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    return page.keyboard.press("Enter");
  }
  if ((await chip.count()) > 0) return chip.press("Enter");
  const field = (await inside.count()) > 0 ? inside : control;
  if ((await field.getAttribute("type")) === "range") return field.press("ArrowRight");
  if ((await field.getAttribute("inputmode")) !== null) return field.press("ArrowUp");
  await field.press("ControlOrMeta+a");
  await page.keyboard.type(field === inside ? "red" : "Other");
}

for (const id of pieces) {
  test(`${id}: every control works with the keyboard alone, and Reset takes all of it back`, async ({
    page,
  }) => {
    const said: string[] = [];
    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) said.push(message.text());
    });
    page.on("pageerror", (error) => said.push(error.message));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, id);
    const code = codeOf(page);
    const opened = await code.textContent();
    const more = panelOf(page).getByRole("button", { name: /^\d+ more$/ });
    if (await more.isVisible()) await more.press("Enter");

    const names = page.locator("[data-panel-controls] [id^=control-][id$=-name]");
    await expect(names.first()).toBeVisible();
    for (const name of await names.all()) {
      const nameId = await name.getAttribute("id");
      const control = page.locator(`[aria-labelledby~="${nameId}"]`).first();
      const before = await code.textContent();
      await pressKeys(page, control);
      await expect.poll(() => code.textContent(), String(nameId)).not.toBe(before);
    }
    const reset = panelOf(page).getByRole("button", { name: "Reset", exact: true });
    await reset.press("Enter");
    await expect(reset).toBeFocused();
    expect(await code.textContent()).toBe(opened);
    expect(said).toEqual([]);
  });

  test(`${id}: fits a phone and a desktop, by day and by night`, async ({ page }) => {
    for (const [width, colorScheme] of [
      [320, "dark"],
      [1280, "light"],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await open(page, id);
      const { panel, scroll } = await page.evaluate(() => {
        const box = document.querySelector("[data-panel]")?.getBoundingClientRect();
        return { panel: box?.right ?? 0, scroll: document.documentElement.scrollWidth };
      });
      expect(scroll).toBe(width);
      expect(panel).toBeLessThanOrEqual(width);
      await page.addScriptTag({ path: AXE });
      const problems = await page.evaluate(async () => {
        const { axe } = window as unknown as { axe: typeof import("axe-core") };
        const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
        const { violations } = await axe.run("[data-panel]", { runOnly: tags });
        return violations.flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id}: ${html}`));
      });
      expect(problems).toEqual([]);
    }
  });
}

withClipboard("copies the code as it stands, all of it", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "button");
  const panel = panelOf(page);
  await panel.getByRole("button", { name: "outline", exact: true }).click();
  await panel.getByRole("textbox", { name: "Text" }).fill("Send");
  await codeOf(page).hover();
  await panel.getByRole("button", { name: "Copy" }).click();
  await expect
    .poll(async () =>
      (await page.evaluate(() => navigator.clipboard.readText())).trim().replaceAll("\r\n", "\n"),
    )
    .toMatch(
      /^import \{ Button \} from "glowyx-ui";[\s\S]*<Button variant="outline">Send<\/Button>;\n\}$/,
    );
});

test("shows a toast once, though the scene brings a Toaster beside the site's", async ({
  page,
}) => {
  await open(page, "toast");
  await stageOf(page).getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator("[data-slot=toast]")).toHaveCount(1);
});

for (const [id, control] of [
  ["banner", "top"],
  ["banner", "bottom"],
  ["navbar", "clear"],
] as const) {
  test(`${id}: stays on the stage with ${control}, where it is fixed to the window`, async ({
    page,
  }) => {
    await open(page, id);
    const piece = stageOf(page).locator(`[data-slot=${id}]`).first();
    await panelOf(page).getByRole("button", { name: control, exact: true }).click();
    await expect.poll(() => piece.evaluate((el) => getComputedStyle(el).position)).toBe("fixed");
    // On the site's header, or below the window's edge, nobody would see what the control did.
    const { stage, box } = await piece.evaluate((el) => {
      const sides = ({ top, bottom }: DOMRect) => ({
        top: Math.round(top),
        bottom: Math.round(bottom),
      });
      const around = el.closest("[data-panel-stage]") as Element;
      return {
        stage: sides(around.getBoundingClientRect()),
        box: sides(el.getBoundingClientRect()),
      };
    });
    expect(box.top).toBeGreaterThanOrEqual(stage.top);
    expect(box.bottom).toBeLessThanOrEqual(stage.bottom);
  });
}

test("folds long code, and brings a change in it into view", async ({ page }) => {
  await open(page, "dialog");
  const panel = panelOf(page);
  const code = codeOf(page);
  const folded = (await code.boundingBox())?.height ?? 0;
  await panel.getByRole("switch", { name: "showCloseButton" }).click();
  await code.scrollIntoViewIfNeeded();
  await expect(code.locator("[data-lit]").first()).toBeInViewport();
  await panel.getByRole("button", { name: /^Show all \d+ lines$/ }).click();
  expect((await code.boundingBox())?.height ?? 0).toBeGreaterThan(folded * 1.5);
  await panel.getByRole("button", { name: "Show fewer lines" }).click();
  expect((await code.boundingBox())?.height).toBe(folded);
});

test("pauses with the prop, and says so in the code", async ({ page }) => {
  await open(page, "aurora");
  await panelOf(page).getByRole("button", { name: "Pause Aurora" }).click();
  await expect(codeOf(page)).toContainText("<Aurora paused />");
  await panelOf(page).getByRole("button", { name: "Play Aurora" }).click();
  await expect(codeOf(page)).toContainText("<Aurora />");
});

test("stands still while motion is paused for the site, and one press plays the stage", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("glowyx-motion", "off"));
  await open(page, "aurora");
  const running = () =>
    stageOf(page).evaluate(
      (stage) =>
        stage.getAnimations({ subtree: true }).filter(({ playState }) => playState === "running")
          .length,
    );
  expect(await running()).toBe(0);
  await expect(codeOf(page)).toContainText("<Aurora />");
  await panelOf(page).getByRole("button", { name: "Play Aurora" }).click();
  await expect.poll(running).toBeGreaterThan(0);
  await expect(codeOf(page)).toContainText("<Aurora />");
});

test("has no Pause where the system asks for less motion, and says why", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "aurora");
  await expect(panelOf(page).getByText("Your system asks for less motion")).toBeVisible();
  const how = panelOf(page).getByRole("link", { name: "How to see it move" });
  await expect(how).toHaveAttribute("href", "/docs/motion/#reduced-motion");
  await expect(panelOf(page).getByRole("button", { name: /^(Pause|Play)/ })).toBeHidden();
});

test("keeps the last colour while another is half typed", async ({ page }) => {
  await open(page, "aurora");
  const field = panelOf(page).getByRole("textbox", { name: "colors 1", exact: true });
  await field.fill("#12");
  await expect(codeOf(page)).toContainText("<Aurora />");
  await field.fill("#123456");
  await expect(codeOf(page)).toContainText(
    'colors={["#123456", "var(--glow-2)", "var(--glow-3)"]}',
  );
});

test("opens the controls that are folded away when the address leads to one", async ({ page }) => {
  await open(page, "combobox");
  const last = await page.evaluate(() => {
    document
      .querySelector<HTMLButtonElement>(
        "[data-panel-controls] button[aria-expanded=false]:not([id])",
      )
      ?.click();
    return new Promise<string>((done) =>
      requestAnimationFrame(() => {
        const all = document.querySelectorAll(
          "[data-panel-controls] [id^=control-]:not([id$=-name])",
        );
        done(all[all.length - 1]?.id ?? "");
      }),
    );
  });
  await page.goto("about:blank");
  await page.goto(`/docs/components/combobox/#${last}`);
  await expect(page.locator(`[id="${last}"]`)).toBeInViewport();
});

test("Try it leads to the control on a phone too, below the stage that stays in sight", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, "select");
  await page.getByRole("link", { name: /^Try it ?: size$/ }).click();
  const chosen = page.getByRole("group", { name: "size" }).getByRole("button", { name: "md" });
  await expect(chosen).toBeFocused();
  const under = await chosen.evaluate((chip) => {
    const { x, y, width, height } = chip.getBoundingClientRect();
    const top = document.elementFromPoint(x + width / 2, y + height / 2);
    return top !== null && !chip.contains(top) ? top.outerHTML : "";
  });
  expect(under).toBe("");
});

test("holds a tooltip open while its side changes, and lets go of it again", async ({ page }) => {
  await open(page, "tooltip");
  const panel = panelOf(page);
  const held = panel.getByRole("switch", { name: "open" });
  await held.click();
  const popup = page.locator("[data-slot=tooltip-content]");
  await expect(popup).toBeVisible();
  await expect(held).toBeFocused();
  const trigger = stageOf(page).getByRole("button", { name: "Add item" });
  const right = async () =>
    ((await popup.boundingBox())?.x ?? 0) > ((await trigger.boundingBox())?.x ?? 0) + 20;
  await panel.getByRole("button", { name: "right", exact: true }).click();
  await expect.poll(right).toBe(true);
  await expect(codeOf(page)).toContainText("<Tooltip open>");
  await page.getByRole("heading", { name: "Installation" }).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 900);
  await expect(popup).toBeHidden();
  await held.click();
  await expect(popup).toHaveCount(0);
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });
  test("has the piece and all of its code, and no controls that do nothing", async ({ page }) => {
    await page.goto("/docs/components/dialog/");
    await expect(stageOf(page).getByRole("button", { name: "Edit profile" })).toBeVisible();
    await expect(page.locator("[data-panel-controls]")).toBeHidden();
    const code = codeOf(page);
    expect(await code.evaluate((box) => box.scrollHeight - box.clientHeight)).toBeLessThanOrEqual(
      1,
    );
    await expect(code).toContainText("import { Button, Dialog");
  });
});
