import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { build, type Rolldown } from "vite";
import { checkReact, reactAlias } from "./react.ts";

/**
 * The no-Tailwind route: an app that loads glowyx-ui/styles.css and nothing else of ours must
 * draw the components as designed, whether the page has no base styles of its own or an
 * ordinary unlayered reset. Needs the package built (npm run build).
 */

const here = import.meta.dirname;
const styles = readFileSync(join(here, "..", "dist", "styles.css"), "utf8");
const hostReset =
  "*{margin:0;padding:0;box-sizing:border-box}button{background:none;border:0;font:inherit}a{color:inherit}";

let script = "";

test.beforeAll(async () => {
  const result = await build({
    configFile: false,
    logLevel: "warn",
    root: join(here, "fixture"),
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    oxc: { jsx: { runtime: "automatic" } },
    resolve: { alias: reactAlias },
    build: {
      write: false,
      minify: false,
      lib: { entry: join(here, "fixture", "main.tsx"), formats: ["iife"], name: "fixture" },
      rolldownOptions: {
        // Base UI's "use client" lines mean nothing in one script. Any other warning still shows.
        onwarn(warning, warn) {
          if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning);
        },
      },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  script = output?.output[0].code ?? "";
  checkReact(script);
});

/** Loads the fixture. With `resizeObserver: "inert"` the page's ResizeObserver never calls back, so a chart keeps the labels the server drew. */
async function open(page: Page, host: string, options?: { resizeObserver?: "live" | "inert" }) {
  await page.setContent(
    `<!doctype html><html><head><style>${styles}</style><style>${host}</style></head>` +
      `<body style="font-family: Georgia, serif"><div id="root"></div></body></html>`,
  );
  if (options?.resizeObserver === "inert") {
    await page.addScriptTag({
      content: "window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };",
    });
  }
  await page.addScriptTag({ content: script });
  await page.getByTestId("dialog").waitFor();
}

function style(page: Page, testId: string) {
  return page.getByTestId(testId).evaluate((el) => {
    const s = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return {
      backgroundColor: s.backgroundColor,
      borderStyle: s.borderTopStyle,
      borderWidth: s.borderTopWidth,
      color: s.color,
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      height: box.height,
      margin: `${s.marginTop} ${s.marginBottom}`,
      opacity: s.opacity,
      padding: s.padding,
      paddingLeft: s.paddingLeft,
      textDecoration: s.textDecorationLine,
      width: box.width,
    };
  });
}

/** The colour that marks and text take in the forced palette. */
function canvasText(page: Page) {
  return page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.color = "CanvasText";
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
}

const transparent = "rgba(0, 0, 0, 0)";

/** The element's box, which must exist. */
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("the element has no box");
  return box;
}

/** Presses Tab until `target` has focus, the way a keyboard user reaches it. */
async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < 100; presses += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the control");
}

/** The element's box-shadow, its border colour, and the alpha (0 to 1) of its focus or invalid ring. */
function ring(locator: Locator) {
  return locator.evaluate((el) => {
    const s = getComputedStyle(el);
    // Split the shadow list at top-level commas; Chromium writes each layer colour first.
    const layers: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < s.boxShadow.length; i += 1) {
      const char = s.boxShadow[i];
      if (char === "(") depth += 1;
      if (char === ")") depth -= 1;
      if (char === "," && depth === 0) {
        layers.push(s.boxShadow.slice(start, i).trim());
        start = i + 1;
      }
    }
    layers.push(s.boxShadow.slice(start).trim());
    // The ring is the widest layer that sits flush with the box: no offset, no blur.
    let ringColour = "";
    let widest = 0;
    for (const layer of layers) {
      const flush = layer.match(/^(.+?)\s+0px 0px 0px (\d+(?:\.\d+)?)px$/);
      if (flush?.[1] && Number(flush[2]) > widest) {
        widest = Number(flush[2]);
        ringColour = flush[1];
      }
    }
    // Paint the colour on a canvas that starts transparent, so a colour it cannot read fails.
    const canvas = document.createElement("canvas").getContext("2d");
    if (!canvas || !ringColour) return { boxShadow: s.boxShadow, borderColor: s.borderTopColor };
    canvas.fillStyle = "rgba(0, 0, 0, 0)";
    canvas.fillStyle = ringColour;
    canvas.fillRect(0, 0, 1, 1);
    const ringAlpha = (canvas.getImageData(0, 0, 1, 1).data[3] ?? 0) / 255;
    return { boxShadow: s.boxShadow, borderColor: s.borderTopColor, ringColour, ringAlpha };
  });
}

/** How faintly the element is drawn: its own opacity times every ancestor's. */
function effectiveOpacity(locator: Locator) {
  return locator.evaluate((el) => {
    let opacity = 1;
    for (let node: Element | null = el; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    return opacity;
  });
}

/** A Select scroll arrow's box, and the inside of its popup's border (the popup's padding box). */
function arrowAndPopup(arrow: Locator) {
  return arrow.evaluate((el) => {
    const popup = el.closest("[data-slot=select-content]");
    if (!popup) throw new Error("the scroll arrow is not inside a Select popup");
    const outer = popup.getBoundingClientRect();
    const s = getComputedStyle(popup);
    const box = el.getBoundingClientRect();
    return {
      arrow: { left: box.left, top: box.top, right: box.right, bottom: box.bottom },
      inside: {
        left: outer.left + Number.parseFloat(s.borderLeftWidth),
        top: outer.top + Number.parseFloat(s.borderTopWidth),
        right: outer.right - Number.parseFloat(s.borderRightWidth),
        bottom: outer.bottom - Number.parseFloat(s.borderBottomWidth),
      },
    };
  });
}

/** Each invalid control in the fixture: where keyboard focus lands, and the element that draws its ring. */
function invalidControls(page: Page, markedBy: "aria-invalid" | "field-invalid") {
  const part = (id: string) => page.getByTestId(`${id}-${markedBy}`);
  const itself = (id: string) => ({ name: id, focus: part(id), ring: part(id) });
  const numberField = part("number-field");
  return [
    itself("input"),
    itself("textarea"),
    itself("select-trigger"),
    { name: "combobox", focus: part("combobox-input"), ring: part("combobox-input").locator("..") },
    {
      name: "number-field",
      focus: numberField.locator("[data-slot=number-field-input]"),
      ring: numberField,
    },
    itself("checkbox"),
    itself("radio"),
    itself("switch"),
  ];
}

/**
 * Popups that open from a trigger inside the fixture's open Dialog. Later components add their
 * row: a trigger inside the dialog, how to open its popup, and where the popup is.
 */
interface InsideDialogRow {
  name: string;
  open(page: Page): Promise<void>;
  popup(page: Page): Locator;
  trigger(page: Page): Locator;
}

const insideDialog: InsideDialogRow[] = [
  {
    name: "select",
    open: (page) => page.getByTestId("dialog-select").click(),
    popup: (page) => page.locator("[data-slot=select-content]"),
    trigger: (page) => page.getByTestId("dialog-select"),
  },
  {
    name: "combobox",
    open: (page) =>
      page
        .getByTestId("dialog-combobox")
        .click({ position: { x: 20, y: 10 } })
        .then(() => page.keyboard.press("ArrowDown")),
    popup: (page) => page.locator("[data-slot=combobox-content]"),
    trigger: (page) => page.getByTestId("dialog-combobox"),
  },
  {
    name: "alert dialog",
    open: (page) => page.getByTestId("dialog-alert-dialog").click(),
    popup: (page) => page.locator("[data-slot=alert-dialog-content]"),
    trigger: (page) => page.getByTestId("dialog-alert-dialog"),
  },
  {
    name: "popover",
    open: (page) => page.getByTestId("dialog-popover").click(),
    popup: (page) => page.locator("[data-slot=popover-content]"),
    trigger: (page) => page.getByTestId("dialog-popover"),
  },
  {
    name: "tooltip",
    open: (page) => page.getByTestId("dialog-tooltip").focus(),
    popup: (page) => page.locator("[data-slot=tooltip-content]"),
    trigger: (page) => page.getByTestId("dialog-tooltip"),
  },
  {
    name: "menu",
    open: (page) => page.getByTestId("dialog-menu").click(),
    popup: (page) => page.locator("[data-slot=menu-content]"),
    trigger: (page) => page.getByTestId("dialog-menu"),
  },
];

/** Presses ArrowDown on the focused trigger, scrolled to the top of the screen, to open its popup. */
async function openFromTop(page: Page, trigger: Locator) {
  await trigger.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
}

for (const [condition, host] of [
  ["with no base styles on the page", ""],
  ["under an unlayered reset", hostReset],
] as const) {
  test.describe(`styles.css ${condition}`, () => {
    test("buttons keep their fill, border, padding and the page's font", async ({ page }) => {
      await open(page, host);
      const filled = await style(page, "button-default");
      expect(filled.backgroundColor).not.toBe(transparent);
      expect(filled.borderWidth).toBe("0px");
      expect(filled.paddingLeft).toBe("20px");
      expect(filled.fontFamily).toContain("Georgia");
      for (const id of ["button-ghost", "button-link"]) {
        const quiet = await style(page, id);
        expect(quiet.backgroundColor, id).toBe(transparent);
        expect(quiet.borderWidth, id).toBe("0px");
      }
      const outline = await style(page, "button-outline");
      expect(outline.borderWidth).toBe("1px");
      expect(outline.borderStyle).toBe("solid");
    });

    test("an alert draws its border, and its status chip is a 24px circle", async ({ page }) => {
      await open(page, host);
      const alert = await style(page, "alert");
      expect(alert.borderWidth).toBe("1px");
      expect(alert.borderStyle).toBe("solid");
      const chip = await page
        .getByTestId("alert")
        .locator("[data-slot=alert-icon]")
        .evaluate((el) => {
          const s = getComputedStyle(el);
          const box = el.getBoundingClientRect();
          return {
            backgroundColor: s.backgroundColor,
            borderRadius: s.borderTopLeftRadius,
            height: box.height,
            width: box.width,
          };
        });
      expect(chip.width).toBe(24);
      expect(chip.height).toBe(24);
      // A radius far beyond half the box still draws a circle.
      expect(Number.parseFloat(chip.borderRadius)).toBeGreaterThanOrEqual(12);
      expect(chip.backgroundColor).not.toBe(transparent);
      expect(chip.backgroundColor).not.toBe(alert.backgroundColor);
    });

    test("a badge is a pill with its fill and the page's font", async ({ page }) => {
      await open(page, host);
      const badge = await style(page, "badge");
      expect(badge.backgroundColor).not.toBe(transparent);
      expect(badge.paddingLeft).toBe("8px");
      expect(badge.fontFamily).toContain("Georgia");
      const radius = await page
        .getByTestId("badge")
        .evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius));
      expect(radius).toBeGreaterThanOrEqual(badge.height / 2);
      const outline = await style(page, "badge-outline");
      expect(outline.borderWidth).toBe("1px");
      expect(outline.borderStyle).toBe("solid");
      expect(outline.backgroundColor).toBe(transparent);
    });

    test("avatars in a group overlap, each ringed in the page's background, and a failed image shows its initials", async ({
      page,
    }) => {
      await open(page, host);
      const avatars = page.getByTestId("avatar-group").locator("[data-slot=avatar]");
      await expect(avatars).toHaveCount(3);
      const first = avatars.nth(0);
      const second = avatars.nth(1);
      await expect(first.locator("img")).toBeVisible();
      await expect(second.getByText("BK")).toBeVisible();
      await expect(second.locator("img")).toHaveCount(0);
      const boxes = await avatars.evaluateAll((els) =>
        els.map((el) => {
          const box = el.getBoundingClientRect();
          return { left: box.left, right: box.right, shadow: getComputedStyle(el).boxShadow };
        }),
      );
      expect(boxes[1].left).toBeLessThan(boxes[0].right);
      expect(boxes[2].left).toBeLessThan(boxes[1].right);
      for (const box of boxes) expect(box.shadow).not.toBe("none");
    });

    test("a kbd draws its border and muted fill in a monospace font", async ({ page }) => {
      await open(page, host);
      const key = await style(page, "kbd");
      expect(key.borderWidth).toBe("1px");
      expect(key.borderStyle).toBe("solid");
      expect(key.backgroundColor).not.toBe(transparent);
      expect(key.fontFamily).toMatch(/^ui-monospace, SFMono-Regular, .*monospace$/);
    });

    test("a two-word key stays on one line in a narrow box", async ({ page }) => {
      await open(page, host);
      const key = page.getByTestId("kbd-narrow");
      const fit = await key.evaluate((el) => ({
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        height: el.getBoundingClientRect().height,
      }));
      expect(fit.scrollHeight).toBeLessThanOrEqual(fit.clientHeight);
      expect(fit.height).toBeLessThanOrEqual(20);
    });

    test("a separator draws a 1px line across its container, and down it when vertical", async ({
      page,
    }) => {
      await open(page, host);
      const across = await style(page, "separator");
      expect(across.width).toBe(300);
      expect(across.height).toBe(1);
      expect(across.backgroundColor).not.toBe(transparent);
      const down = await style(page, "separator-vertical");
      expect(down.height).toBe(40);
      expect(down.width).toBe(1);
      expect(down.backgroundColor).not.toBe(transparent);
    });

    test("a link styled with buttonVariants matches the Button", async ({ page }) => {
      await open(page, host);
      const button = await style(page, "button-lg");
      const link = await style(page, "link-button");
      expect(link.textDecoration).toBe("none");
      expect(link.color).toBe(button.color);
      expect(link.fontSize).toBe(button.fontSize);
      expect(link.height).toBe(button.height);
    });

    test("the input fills its container and uses the page's font", async ({ page }) => {
      await open(page, host);
      const input = await style(page, "input");
      expect(input.width).toBe(300);
      expect(input.height).toBe(40);
      expect(input.fontFamily).toContain("Georgia");
    });

    test("the textarea fills its container, uses the page's font and draws its own border", async ({
      page,
    }) => {
      await open(page, host);
      const textarea = await style(page, "textarea");
      expect(textarea.width).toBe(300);
      expect(textarea.fontFamily).toContain("Georgia");
      expect(textarea.borderWidth).toBe("1px");
    });

    test("the select trigger matches the input's frame and font", async ({ page }) => {
      await open(page, host);
      const trigger = await style(page, "select-trigger");
      expect(trigger.height).toBe(40);
      expect(trigger.fontFamily).toContain("Georgia");
      expect(trigger.borderWidth).toBe("1px");
    });

    test("the combobox frame matches the input's, and its inner input draws no border", async ({
      page,
    }) => {
      await open(page, host);
      const frame = await page
        .getByTestId("combobox-input")
        .evaluate((el) => (el.parentElement as HTMLElement).getBoundingClientRect().height);
      expect(frame).toBe(40);
      const input = await style(page, "combobox-input");
      expect(input.borderWidth).toBe("0px");
      expect(input.fontFamily).toContain("Georgia");
    });

    test("the number field's frame matches the input's, and its inner input draws no border", async ({
      page,
    }) => {
      await open(page, host);
      const frame = await page
        .getByTestId("number-field")
        .evaluate((el) => el.getBoundingClientRect().height);
      expect(frame).toBe(40);
      const input = await page
        .getByTestId("number-field")
        .locator("[data-slot=number-field-input]")
        .evaluate((el) => {
          const s = getComputedStyle(el);
          return { borderWidth: s.borderTopWidth, fontFamily: s.fontFamily };
        });
      expect(input.borderWidth).toBe("0px");
      expect(input.fontFamily).toContain("Georgia");
    });

    test("a checkbox is a 16px box with its own border", async ({ page }) => {
      await open(page, host);
      const checkbox = await style(page, "checkbox");
      expect(checkbox.width).toBe(16);
      expect(checkbox.height).toBe(16);
      expect(checkbox.borderWidth).toBe("1px");
    });

    test("a radio is a 16px circle with its own border", async ({ page }) => {
      await open(page, host);
      const radio = await style(page, "radio");
      expect(radio.width).toBe(16);
      expect(radio.height).toBe(16);
      expect(radio.borderWidth).toBe("1px");
    });

    test("a switch keeps its 40 by 24 track", async ({ page }) => {
      await open(page, host);
      const toggle = await style(page, "switch");
      expect(toggle.width).toBe(40);
      expect(toggle.height).toBe(24);
    });

    test("an unpressed toggle has no browser fill, and a pressed one shows its own", async ({
      page,
    }) => {
      await open(page, host);
      const off = await style(page, "toggle");
      expect(off.backgroundColor).toBe(transparent);
      expect(off.fontFamily).toContain("Georgia");
      const on = await style(page, "toggle-pressed");
      expect(on.backgroundColor).not.toBe(transparent);
      expect(on.fontFamily).toContain("Georgia");
    });

    test("a slider's thumb is a 20px circle on a 6px track", async ({ page }) => {
      await open(page, host);
      const size = (slot: string) =>
        page
          .getByTestId("slider")
          .locator(`[data-slot=${slot}]`)
          .evaluate((el) => {
            const box = el.getBoundingClientRect();
            return { width: box.width, height: box.height };
          });
      const thumb = await size("slider-thumb");
      expect(thumb.width).toBe(20);
      expect(thumb.height).toBe(20);
      expect((await size("slider-track")).height).toBe(6);
    });

    test("titles and descriptions drawn as headings and paragraphs have no margins", async ({
      page,
    }) => {
      await open(page, host);
      for (const id of ["card-title", "card-description", "dialog-title", "dialog-description"]) {
        expect((await style(page, id)).margin, id).toBe("0px 0px");
      }
    });

    test("a long Select list keeps its scroll arrows inside the popup's border", async ({
      page,
    }) => {
      // A short screen, so the list is taller than the space. Reduced motion, so the popup
      // opens at full size rather than scaling up.
      await page.setViewportSize({ width: 900, height: 240 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, host);
      // The fixture's dialog opens modal and holds focus; close it to reach the page.
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      await page.getByTestId("select-long-trigger").focus();
      await page.keyboard.press("ArrowDown");
      const popup = page.locator("[data-slot=select-content]");
      await expect(popup).toBeVisible();
      // The list opens at its top, where only the down arrow shows; End scrolls it to the
      // bottom, where only the up arrow does.
      for (const [slot, key] of [
        ["select-scroll-down-arrow", ""],
        ["select-scroll-up-arrow", "End"],
      ] as const) {
        if (key) await page.keyboard.press(key);
        const arrow = popup.locator(`[data-slot=${slot}]`);
        await expect(arrow).toHaveAttribute("data-visible", "");
        const { arrow: box, inside } = await arrowAndPopup(arrow);
        expect.soft(box.left, `${slot} left`).toBeGreaterThanOrEqual(inside.left);
        expect.soft(box.right, `${slot} right`).toBeLessThanOrEqual(inside.right);
        expect.soft(box.top, `${slot} top`).toBeGreaterThanOrEqual(inside.top);
        expect.soft(box.bottom, `${slot} bottom`).toBeLessThanOrEqual(inside.bottom);
      }
    });

    for (const row of insideDialog) {
      test(`a ${row.name} opened inside the open dialog paints above it, and Escape closes only it`, async ({
        page,
      }) => {
        await open(page, host);
        await row.open(page);
        const popup = row.popup(page);
        await expect(popup).toBeVisible();
        // Whatever is drawn at the popup's centre must belong to the popup, not the dialog.
        const paintsAbove = await popup.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return hit !== null && el.contains(hit);
        });
        expect(paintsAbove).toBe(true);
        await page.keyboard.press("Escape");
        await expect(popup).toBeHidden();
        await expect(page.getByTestId("dialog")).toBeVisible();
        await expect(row.trigger(page)).toBeFocused();
      });
    }

    test("a toast paints above an open dialog and closes without closing it", async ({ page }) => {
      await open(page, host);
      await page.getByTestId("dialog-toast").click();
      const toast = page.locator("[data-slot=toast]");
      await expect(toast).toBeVisible();
      // Whatever is drawn at the toast's centre must belong to the toast, not the dialog's backdrop.
      const paintsAbove = await toast.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return hit !== null && el.contains(hit);
      });
      expect(paintsAbove).toBe(true);
      // Pressing the toast is an outside press of the dialog: the dialog must stay open.
      await toast.locator("[data-slot=toast-close]").click();
      await expect(toast).toBeHidden();
      await expect(page.getByTestId("dialog")).toBeVisible();
    });

    test("a long unbroken URL wraps inside a toast and an alert on a 320px phone screen", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      // Reduced motion, so the toast is measured where it settles rather than mid-slide.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, host);
      // The fixture's dialog opens modal and holds focus; close it to reach the page.
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      await page.getByTestId("toast-long-url").click();
      const toast = page.locator("[data-slot=toast]");
      await expect(toast).toBeVisible();
      const alert = page.getByTestId("alert-long-url");
      const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
      for (const [name, surface, description] of [
        ["toast", toast, toast.locator("[data-slot=toast-description]")],
        ["alert", alert, alert.locator("[data-slot=alert-description]")],
      ] as const) {
        const text = await description.evaluate((el) => ({
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        }));
        // Soft, so one run reports both surfaces.
        expect.soft(text.scrollWidth, `${name} description`).toBeLessThanOrEqual(text.clientWidth);
        const right = await surface.evaluate((el) => el.getBoundingClientRect().right);
        expect.soft(right, `${name} right edge`).toBeLessThanOrEqual(viewportWidth);
      }
    });

    test("a mouse press on a toast's action keeps a non-modal dialog open, with focus inside it", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, host);
      // The fixture's dialog opens modal and holds focus; close it to reach the page.
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      const trigger = page.getByTestId("non-modal-dialog-trigger");
      await trigger.click();
      const dialog = page.getByTestId("non-modal-dialog");
      await expect(dialog).toHaveAttribute("data-open", "");
      await page.getByTestId("non-modal-dialog-toast").click();
      const toast = page.locator("[data-slot=toast]");
      // A real mouse press: had the action taken focus, focus would have left the dialog and closed it.
      await toast.getByRole("button", { name: "Undo" }).click();
      // The action closes its toast; once it is gone, the press has played out.
      await expect(toast).toHaveCount(0);
      await expect(dialog).toHaveAttribute("data-open", "");
      const focus = await dialog.evaluate((el) => ({
        inside: el.contains(document.activeElement),
        on: document.activeElement?.tagName ?? "nothing",
      }));
      expect(focus.inside, `focus is on ${focus.on}`).toBe(true);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    /** Opens a fixture popup from a trigger at the top of a `height`-tall phone screen. */
    async function openLongPopup(page: Page, height: number, trigger: string, popup: string) {
      await page.setViewportSize({ width: 320, height });
      // Reduced motion, so the popup opens at full size rather than scaling up.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, host);
      // The fixture's dialog opens modal and holds focus; close it to reach the page.
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      await openFromTop(page, page.getByTestId(trigger));
      const list = page.locator(`[data-slot=${popup}]`);
      await expect(list).toBeVisible();
      return list.evaluate((el) => ({
        bottom: el.getBoundingClientRect().bottom,
        height: el.getBoundingClientRect().height,
        viewport: window.innerHeight,
      }));
    }

    test("a long Select popup ends inside the viewport", async ({ page }) => {
      const box = await openLongPopup(page, 480, "select-long-trigger", "select-content");
      expect(box.bottom).toBeLessThanOrEqual(box.viewport);
    });

    test("a long Select opened by mouse lines its selected item up with the trigger", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, host);
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      const trigger = page.getByTestId("select-long-trigger");
      // Pad the page and put the trigger mid-screen: within 20px of an edge, Base UI places the
      // popup beside the trigger instead of lining the selected item up with it.
      await page.evaluate(() => {
        document.body.style.padding = "3000px 0";
      });
      await trigger.evaluate((el) => {
        const box = el.getBoundingClientRect();
        window.scrollBy(0, box.top + box.height / 2 - window.innerHeight / 2);
      });
      await trigger.click();
      await page.getByRole("option", { name: "Row 28" }).click();
      const popup = page.locator("[data-slot=select-content]");
      await expect(popup).toBeHidden();
      await trigger.click();
      await expect(popup).toBeVisible();
      await expect(popup).toHaveAttribute("data-side", "none");
      const offset = () =>
        page.evaluate(() => {
          const centre = (selector: string) => {
            const box = document.querySelector(selector)?.getBoundingClientRect();
            return box ? box.top + box.height / 2 : Number.NaN;
          };
          return (
            centre("[data-slot=select-item][data-selected] [data-slot=select-item-text]") -
            centre("[data-testid=select-long-trigger] [data-slot=select-value]")
          );
        });
      await expect.poll(async () => Math.abs(await offset())).toBeLessThanOrEqual(2);
      const box = await popup.evaluate((el) => ({
        top: el.getBoundingClientRect().top,
        bottom: el.getBoundingClientRect().bottom,
        viewport: window.innerHeight,
      }));
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(box.viewport);
    });

    test("a long Combobox popup ends inside the viewport", async ({ page }) => {
      // Short enough that the space below the input is under the popup's 19.5rem cap.
      const box = await openLongPopup(page, 300, "combobox-long-input", "combobox-content");
      expect(box.bottom).toBeLessThanOrEqual(box.viewport);
    });

    test("a long Combobox popup stops in the middle of a row's text on a tall screen", async ({
      page,
    }) => {
      // Cut under its text, a row would look like the last one.
      const box = await openLongPopup(page, 900, "combobox-long-input", "combobox-content");
      expect(box.height).toBeLessThanOrEqual(312);
      const shown = await page.locator("[data-slot=combobox-list]").evaluate((list) => {
        const { bottom } = list.getBoundingClientRect();
        const row = [...list.querySelectorAll("[data-slot=combobox-item]")]
          .map((item) => item.getBoundingClientRect())
          .find((item) => item.bottom > bottom + 1);
        return row ? (bottom - row.top) / row.height : Number.NaN;
      });
      expect(shown).toBeGreaterThan(0.25);
      expect(shown).toBeLessThan(0.6);
    });

    test("a long menu stays inside the viewport and scrolls", async ({ page }) => {
      const box = await openLongPopup(page, 480, "menu-long-trigger", "menu-content");
      expect(box.bottom).toBeLessThanOrEqual(box.viewport);
      const scrolls = await page
        .locator("[data-slot=menu-content]")
        .evaluate((el) => el.scrollHeight > el.clientHeight);
      expect(scrolls).toBe(true);
    });

    test("a menu link item looks like the other items", async ({ page }) => {
      await open(page, host);
      // The fixture's dialog opens modal and holds focus; close it to reach the page.
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      await page.getByTestId("menu-trigger").click();
      const link = await style(page, "menu-link-item");
      const item = await style(page, "menu-item");
      expect(link.color).toBe(item.color);
      expect(link.textDecoration).toBe("none");
    });

    test("a fieldset draws no browser frame and fits its container", async ({ page }) => {
      await open(page, host);
      const fieldset = await style(page, "fieldset");
      expect(fieldset.borderWidth).toBe("0px");
      expect(fieldset.padding).toBe("0px");
      expect(fieldset.margin).toBe("0px 0px");
      expect(fieldset.width).toBeLessThanOrEqual(300);
    });

    test("a label around a disabled control is dimmed", async ({ page }) => {
      await open(page, host);
      expect((await style(page, "label-disabled")).opacity).toBe("0.5");
    });

    test("a disabled control is dimmed once, inside a label or frame or on its own", async ({
      page,
    }) => {
      await open(page, host);
      const id = (testId: string) => page.getByTestId(testId);
      const combobox = id("combobox-input-disabled").locator("..");
      const numberField = id("number-field-disabled");
      const dimmed: [string, Locator][] = [
        ["switch in a Label", id("switch-disabled-in-label")],
        ["checkbox in a Label", id("checkbox-disabled-in-label")],
        ["switch in a FieldLabel", id("switch-disabled-in-field-label")],
        ["switch on its own", id("switch-disabled")],
        ["checkbox on its own", id("checkbox-disabled")],
        ["combobox frame", combobox],
        ["combobox input", combobox.locator("[data-slot=combobox-input]")],
        ["combobox clear button", combobox.locator("[data-slot=combobox-clear]")],
        ["combobox trigger", combobox.locator("[data-slot=combobox-trigger]")],
        ["number field frame", numberField],
        ["number field input", numberField.locator("[data-slot=number-field-input]")],
        ["number field minus", numberField.locator("[data-slot=number-field-decrement]")],
        ["number field plus", numberField.locator("[data-slot=number-field-increment]")],
        // In an enabled field, a stepper disabled at the limit still dims itself.
        [
          "minus at the minimum",
          id("number-field-at-min").locator("[data-slot=number-field-decrement]"),
        ],
      ];
      for (const [name, part] of dimmed) {
        expect.soft(await effectiveOpacity(part), name).toBe(0.5);
      }
    });

    test("an invalid control with keyboard focus shows a full-strength ring", async ({ page }) => {
      // Reduced motion drops the 150 ms transition, so each reading is the settled style.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, host);
      // The fixture's dialog opens modal and holds focus; close it to reach the page.
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      for (const markedBy of ["aria-invalid", "field-invalid"] as const) {
        for (const control of invalidControls(page, markedBy)) {
          const where = `${control.name} (${markedBy})`;
          const unfocused = await ring(control.ring);
          await tabTo(page, control.focus);
          const focused = await ring(control.ring);
          // Soft, so one run reports every control that falls short.
          expect.soft(focused.boxShadow, where).not.toBe(unfocused.boxShadow);
          expect.soft(focused.ringAlpha, where).toBe(1);
          expect.soft(focused.borderColor, `${where} keeps its border`).toBe(unfocused.borderColor);
        }
      }
    });

    test("the dialog fits a 320px phone screen", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      expect((await style(page, "dialog")).width).toBeLessThanOrEqual(288);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
    });

    test("a dialog keeps to a 320px phone screen and wraps a long unbroken URL", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      // Reduced motion, so the dialog is measured at full size rather than scaling up.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, host);
      // The fixture's dialog opens modal and holds focus; close it to reach the page.
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      await page.getByTestId("dialog-long-url-trigger").click();
      const dialog = page.getByTestId("dialog-long-url");
      await expect(dialog).toHaveAttribute("data-open", "");
      await expect(dialog).not.toHaveAttribute("data-starting-style");
      // 320 less the viewport's 16px padding on each side, whatever the content's own width.
      expect((await style(page, "dialog-long-url")).width).toBeLessThanOrEqual(288);
      const text = await page
        .getByTestId("dialog-long-url-description")
        .evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
      expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth);
    });

    test("a preview card link inherits the text colour and keeps its underline", async ({
      page,
    }) => {
      await open(page, host);
      const link = await style(page, "preview-card-link");
      const parent = await style(page, "preview-card-parent");
      expect(link.color).toBe(parent.color);
      expect(link.textDecoration).toBe("underline");
    });

    test("a popover pads the popup surface to 16px", async ({ page }) => {
      await open(page, host);
      await page.getByTestId("dialog-popover").click();
      const popup = page.locator("[data-slot=popover-content]");
      await expect(popup).toBeVisible();
      const surface = await popup.evaluate((el) => {
        const s = getComputedStyle(el);
        return { padding: s.paddingTop, paddingLeft: s.paddingLeft, border: s.borderTopWidth };
      });
      expect(surface.padding).toBe("16px");
      expect(surface.paddingLeft).toBe("16px");
      expect(surface.border).toBe("1px");
    });

    test("a drawer fits a 320px phone screen and scrolls its content", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      await page.getByTestId("drawer-trigger").click();
      const popup = page.locator("[data-slot=drawer-content]");
      await expect(popup).toBeVisible();
      await expect(async () => {
        const box = await popup.boundingBox();
        expect(box?.x).toBeGreaterThan(0);
        expect(box ? box.x + box.width : 0).toBe(320);
      }).toPass();
      const box = await popup.boundingBox();
      expect(box?.width).toBeLessThanOrEqual(272);
      const inner = await page.locator("[data-slot=drawer-inner]").evaluate((el) => {
        const before = { clientHeight: el.clientHeight, scrollHeight: el.scrollHeight };
        el.scrollTop = 200;
        return { ...before, scrollTop: el.scrollTop };
      });
      expect(inner.scrollHeight).toBeGreaterThan(inner.clientHeight);
      expect(inner.scrollTop).toBe(200);
    });

    test("a tab list wider than its container scrolls inside it, and End brings the last tab into view", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      await page.keyboard.press("Escape");
      const wrapper = page.getByTestId("tabs-narrow");
      const list = wrapper.locator("[data-slot=tabs-list]");
      const outer = await wrapper.boundingBox();
      const box = await list.boundingBox();
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
        (outer?.x ?? 0) + (outer?.width ?? 0) + 0.5,
      );
      expect(await list.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      await wrapper.getByRole("tab", { name: "Section 1" }).click();
      await page.keyboard.press("End");
      const last = wrapper.getByRole("tab", { name: "Section 8" });
      await expect(last).toBeFocused();
      await expect(last).toHaveAttribute("aria-selected", "true");
      await expect(async () => {
        const tab = await last.boundingBox();
        const view = await list.boundingBox();
        expect(tab?.x ?? 0).toBeGreaterThanOrEqual((view?.x ?? 0) - 0.5);
        expect((tab?.x ?? 0) + (tab?.width ?? 0)).toBeLessThanOrEqual(
          (view?.x ?? 0) + (view?.width ?? 0) + 0.5,
        );
      }).toPass();
    });

    test("a tab reached by an arrow key keeps its focus ring inside the list", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      await page.keyboard.press("Escape");
      const wrapper = page.getByTestId("tabs-narrow");
      const list = wrapper.locator("[data-slot=tabs-list]");
      const tabs = wrapper.getByRole("tab");
      const count = await tabs.count();
      expect(count).toBeGreaterThan(2);
      await tabs.first().click();
      const presses = [
        ...Array.from({ length: count - 1 }, () => "ArrowRight"),
        ...Array.from({ length: count - 1 }, () => "ArrowLeft"),
      ];
      let index = 0;
      for (const key of presses) {
        index += key === "ArrowRight" ? 1 : -1;
        await page.keyboard.press(key);
        const tab = tabs.nth(index);
        await expect(tab).toBeFocused();
        // The 3px ring must have room on both sides, so the tab sits 3px or more inside the list.
        await expect(
          async () => {
            const box = await tab.boundingBox();
            const view = await list.boundingBox();
            expect(box?.x ?? 0).toBeGreaterThanOrEqual((view?.x ?? 0) + 3 - 0.5);
            expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
              (view?.x ?? 0) + (view?.width ?? 0) - 3 + 0.5,
            );
          },
          `tab ${index + 1} after ${key}`,
        ).toPass();
      }
    });

    test("the selected tab is drawn on its own fill inside the pill-shaped list", async ({
      page,
    }) => {
      await open(page, host);
      await page.keyboard.press("Escape");
      const wrapper = page.getByTestId("tabs-narrow");
      const list = wrapper.locator("[data-slot=tabs-list]");
      const fill = (el: Locator) => el.evaluate((node) => getComputedStyle(node).backgroundColor);
      const listFill = await fill(list);
      const selected = await fill(wrapper.getByRole("tab", { name: "Section 1" }));
      expect(selected).not.toBe(transparent);
      expect(selected).not.toBe(listFill);
      expect(await fill(wrapper.getByRole("tab", { name: "Section 2" }))).toBe(transparent);
      const pill = await list.evaluate((el) => ({
        radius: Number.parseFloat(getComputedStyle(el).borderTopLeftRadius),
        height: el.getBoundingClientRect().height,
      }));
      expect(pill.radius).toBeGreaterThanOrEqual(pill.height / 2);
    });

    test("the selected tab draws a primary bar under its label, and the others do not", async ({
      page,
    }) => {
      await open(page, host);
      await page.keyboard.press("Escape");
      const wrapper = page.getByTestId("tabs-narrow");
      const bar = (name: string) =>
        wrapper.getByRole("tab", { name }).evaluate((el) => {
          const s = getComputedStyle(el, "::after");
          return { opacity: s.opacity, backgroundColor: s.backgroundColor };
        });
      const primary = (await style(page, "button-default")).backgroundColor;
      expect(await bar("Section 1")).toEqual({ opacity: "1", backgroundColor: primary });
      expect((await bar("Section 2")).opacity).toBe("0");
    });

    test("a closed accordion panel is hidden until found, and opens when the browser finds its text", async ({
      page,
    }) => {
      await open(page, host);
      await page.keyboard.press("Escape");
      const accordion = page.getByTestId("accordion");
      const panel = accordion.locator("[data-slot=accordion-content]", {
        hasText: "Returns are free for 30 days.",
      });
      await expect(panel).toHaveAttribute("hidden", "until-found");
      await expect(panel).toBeHidden();
      await panel.evaluate((el) => el.dispatchEvent(new Event("beforematch")));
      await expect(panel).toBeVisible();
      await expect(accordion.getByRole("button", { name: "Returns" })).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    });

    test("an open accordion panel grows with its content", async ({ page }) => {
      await open(page, host);
      await page.keyboard.press("Escape");
      const accordion = page.getByTestId("accordion");
      await accordion.getByRole("button", { name: "Details" }).click();
      const panel = accordion.locator("[data-slot=accordion-content]", { hasText: "Show more" });
      await expect(async () => {
        expect(
          await panel.evaluate((el) => el.style.getPropertyValue("--accordion-panel-height")),
        ).toBe("auto");
      }).toPass();
      await accordion.getByRole("button", { name: "Show more" }).click();
      const { client, scroll } = await panel.evaluate((el) => ({
        client: el.clientHeight,
        scroll: el.scrollHeight,
      }));
      expect(client).toBe(scroll);
      expect(client).toBeGreaterThan(200);
    });

    test("an accordion's chevron turns half way round once its section is open, with reduced motion", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, host);
      await page.keyboard.press("Escape");
      const trigger = page.getByTestId("accordion").getByRole("button", { name: "Returns" });
      const turn = () => trigger.locator("svg").evaluate((el) => getComputedStyle(el).rotate);
      expect(await turn()).toBe("none");
      await trigger.click();
      await expect(async () => expect(await turn()).toBe("180deg")).toPass();
    });

    test("a long unbroken word in an accordion's trigger or panel stays inside it at 320px", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      await page.keyboard.press("Escape");
      const accordion = page.getByTestId("accordion-long");
      const trigger = accordion.locator("[data-slot=accordion-trigger]");
      const body = accordion.locator("[data-slot=accordion-body]");
      await expect(body).toBeVisible();
      const fits = (el: Locator) => el.evaluate((node) => node.scrollWidth <= node.clientWidth);
      expect(await fits(trigger)).toBe(true);
      expect(await fits(body)).toBe(true);
      const outer = await trigger.boundingBox();
      const chevron = await trigger.locator("svg").boundingBox();
      expect((chevron?.x ?? 0) + (chevron?.width ?? 0)).toBeLessThanOrEqual(
        (outer?.x ?? 0) + (outer?.width ?? 0) + 0.5,
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    });

    test("an open collapsible shows all of its content, and none once closed", async ({ page }) => {
      await open(page, host);
      await page.keyboard.press("Escape");
      const collapsible = page.getByTestId("collapsible");
      const content = collapsible.locator("[data-slot=collapsible-content]");
      await collapsible.getByRole("button", { name: "Show items" }).click();
      await expect(async () => {
        expect(
          await content.evaluate((el) => el.style.getPropertyValue("--collapsible-panel-height")),
        ).toBe("auto");
      }).toPass();
      const { client, scroll } = await content.evaluate((el) => ({
        client: el.clientHeight,
        scroll: el.scrollHeight,
      }));
      expect(client).toBe(scroll);
      expect(client).toBeGreaterThan(0);
      await collapsible.getByRole("button", { name: "Show items" }).click();
      await expect(content).toBeHidden();
    });

    test("a long unbroken word in a tab panel stays inside it at 320px", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      await page.keyboard.press("Escape");
      const panel = page.getByTestId("tabs-long").locator("[data-slot=tabs-content]");
      await expect(panel).toBeVisible();
      expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    });

    test("a long unbroken word in a collapsible's content stays inside it at 320px", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      await page.keyboard.press("Escape");
      const content = page
        .getByTestId("collapsible-long")
        .locator("[data-slot=collapsible-content]");
      await expect(content).toBeVisible();
      expect(await content.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    });

    test("a long breadcrumb trail wraps on a 320px phone instead of widening the page", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      await page.keyboard.press("Escape");
      const trail = page.getByTestId("breadcrumbs-long");
      const items = trail.locator("[data-slot=breadcrumbs-item]");
      const first = await items.first().boundingBox();
      const last = await items.last().boundingBox();
      expect(first).not.toBeNull();
      expect(last).not.toBeNull();
      // Wrapped: the last crumb sits on a line below the first.
      expect(last?.y ?? 0).toBeGreaterThan((first?.y ?? 0) + (first?.height ?? 0) - 1);
      // Every crumb, the one unbroken word included, ends inside the phone.
      const rights = await items.evaluateAll((els) =>
        els.map((el) => el.getBoundingClientRect().right),
      );
      for (const right of rights) expect(right).toBeLessThanOrEqual(320);
      const link = trail.locator("[data-slot=breadcrumbs-link]", { hasText: "files.example.com" });
      expect(await link.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      // The prebuilt stylesheet has no preflight to take the numbers off the list.
      expect(
        await trail
          .locator("[data-slot=breadcrumbs-list]")
          .evaluate((el) => getComputedStyle(el).listStyleType),
      ).toBe("none");
    });

    test("a ten-page pagination fits a 320px phone, and Previous and Next keep their names", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      await page.keyboard.press("Escape");
      const nav = page.getByRole("navigation", { name: "Pagination" });
      const previous = nav.getByRole("link", { name: "Previous" });
      await expect(previous).toBeVisible();
      await expect(nav.getByRole("link", { name: "Next" })).toBeVisible();
      expect((await previous.boundingBox())?.width).toBeLessThanOrEqual(36.5);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      // Every item, wrapped or not, ends inside the phone.
      const rights = await nav
        .locator("[data-slot=pagination-item]")
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
      expect(rights.length).toBe(9);
      for (const right of rights) expect(right).toBeLessThanOrEqual(320);
      // The prebuilt stylesheet has no preflight to take the bullets off the list.
      expect(
        await nav
          .locator("[data-slot=pagination-list]")
          .evaluate((el) => getComputedStyle(el).listStyleType),
      ).toBe("none");
      await page.setViewportSize({ width: 1280, height: 720 });
      expect((await previous.boundingBox())?.width).toBeGreaterThan(60);
    });

    test("a scroll area that overflows takes focus, shows its ring, scrolls with the arrow keys and draws its thumb", async ({
      page,
    }) => {
      await open(page, host);
      await page.keyboard.press("Escape");
      const viewport = page.getByTestId("scroll-area").locator("[data-slot=scroll-area-viewport]");
      await tabTo(page, viewport);
      expect((await ring(viewport)).ringAlpha).toBe(1);
      for (let presses = 0; presses < 3; presses += 1) await page.keyboard.press("ArrowDown");
      await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
      const thumb = page
        .getByTestId("scroll-area")
        .locator("[data-slot=scroll-area-thumb][data-orientation=vertical]");
      await expect(thumb).toBeVisible();
      const height = (await thumb.boundingBox())?.height ?? 0;
      expect(height).toBeGreaterThan(10);
      expect(height).toBeLessThan(120);
      expect(await thumb.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(
        transparent,
      );
    });

    test("a table wider than a 320px phone scrolls inside its container, which the keyboard can reach", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      await page.keyboard.press("Escape");
      const container = page.getByTestId("table-wide").locator("[data-slot=table-container]");
      await expect(container).toHaveAttribute("tabindex", "0");
      await expect(container).toHaveRole("group");
      await expect(container).toHaveAccessibleName("Orders");
      await tabTo(page, container);
      expect((await ring(container)).ringAlpha).toBe(1);
      for (let presses = 0; presses < 4; presses += 1) await page.keyboard.press("ArrowRight");
      await expect.poll(() => container.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      await page.setViewportSize({ width: 1280, height: 720 });
      await expect(container).not.toHaveAttribute("tabindex");
    });

    test("nothing hidden escapes a scrolling app shell", async ({ page }) => {
      for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: 720 });
        await open(page, host);
        await page.keyboard.press("Escape");
        await expect(page.getByTestId("dialog")).toBeHidden();
        const seen = await page.evaluate(() => {
          // The usual app layout: the main area scrolls, and has no position of its own. The spacer
          // starts every part below the fold. The padding matters: a hidden box sits 1px up and to
          // the left of its place, and a page never grows for what lies past its left edge.
          const shell = document.createElement("main");
          shell.style.cssText =
            "box-sizing: border-box; height: 600px; overflow: auto; padding: 16px";
          const spacer = document.createElement("div");
          spacer.style.height = "2000px";
          shell.append(spacer, document.getElementById("root") as HTMLElement);
          document.body.append(shell);
          // An absolute box scrolls with, and is clipped by, the scroller around it only when its
          // containing block is that scroller or something inside it.
          const escaped: string[] = [];
          for (const el of shell.querySelectorAll("*")) {
            // offsetParent is the containing block. SVG elements have none.
            if (!(el instanceof HTMLElement) || el.getClientRects().length === 0) continue;
            if (getComputedStyle(el).position !== "absolute") continue;
            let scroller = el.parentElement as HTMLElement;
            while (!/auto|scroll/.test(getComputedStyle(scroller).overflow))
              scroller = scroller.parentElement as HTMLElement;
            if (scroller.contains(el.offsetParent)) continue;
            const part = el.closest("[data-slot]")?.getAttribute("data-slot");
            const what = el.getAttribute("name") ?? el.textContent?.slice(0, 20);
            escaped.push(`${el.localName} "${what}" in ${part}`);
          }
          const { scrollWidth, scrollHeight } = document.documentElement;
          return { scrollWidth, scrollHeight, escaped };
        });
        expect(seen, `at ${width}px`).toEqual({
          scrollWidth: width,
          scrollHeight: 720,
          escaped: [],
        });
      }
    });

    test("a part hidden with sr-only takes no room", async ({ page }) => {
      await open(page, host);
      const box = page.getByTestId("hidden-parts");
      // In the layout, each would add its height and a gap above the input.
      const inLayout = await box
        .locator("> .sr-only")
        .evaluateAll((parts) =>
          parts
            .filter((part) => getComputedStyle(part).position !== "absolute")
            .map((part) => part.getAttribute("data-slot")),
        );
      expect(inLayout).toEqual([]);
      const input = await box.locator("> [data-slot=input]").boundingBox();
      expect(input?.y).toBe((await box.boundingBox())?.y);
    });

    test("a field or label with no hidden input to hold stays under a sticky header", async ({
      page,
    }) => {
      await open(page, host);
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      // With no z-index, as in many app layouts, the header shows under any positioned part after it.
      await page.evaluate(() => {
        const header = document.createElement("header");
        header.style.cssText = "position: sticky; top: 0; height: 200px; background: white";
        document.body.prepend(header);
      });
      const over: string[] = [];
      for (const id of ["input-field-invalid", "field-unnamed", "label-unnamed"]) {
        const onTop = await page.getByTestId(id).evaluate((el) => {
          const part = el.closest("[data-slot=field]") ?? el;
          window.scrollBy(0, part.getBoundingClientRect().top - 20);
          const { left, top, height } = part.getBoundingClientRect();
          return document.elementFromPoint(left + 8, top + height / 2)?.localName;
        });
        if (onTop !== "header") over.push(`${id}: ${onTop}`);
      }
      expect(over).toEqual([]);
    });

    test("what a caller pins in a scroll area stays put while the rest scrolls", async ({
      page,
    }) => {
      await open(page, host);
      const gaps = await page.getByTestId("scroll-area").evaluate((area) => {
        // While it holds a hidden input, the content is what a pinned child is placed against.
        area.querySelector("input[name=seats]")?.remove();
        const pinned = document.createElement("div");
        pinned.style.cssText = "position: absolute; right: 0; bottom: 0; width: 20px; height: 20px";
        area.querySelector("[data-slot=scroll-area-content]")?.append(pinned);
        const viewport = area.querySelector("[data-slot=scroll-area-viewport]") as HTMLElement;
        const gap = () =>
          area.getBoundingClientRect().bottom - pinned.getBoundingClientRect().bottom;
        const before = gap();
        viewport.scrollTop = 100;
        return { before, scrolled: viewport.scrollTop, after: gap() };
      });
      expect(gaps).toEqual({ before: 0, scrolled: 100, after: 0 });
    });

    test("a chart's hidden table adds no scroll to a 320px page that ends with the chart", async ({
      page,
    }) => {
      // Shorter than the chart, so the page's height is the chart's.
      await page.setViewportSize({ width: 320, height: 200 });
      for (const chart of ["line-chart"]) {
        await open(page, host);
        await page.keyboard.press("Escape");
        await expect(page.getByTestId("dialog")).toBeHidden();
        // Only this chart shows, and its table's columns are too wide for a phone in any font.
        await page.addStyleTag({
          content:
            `body{margin:0}#root>:not([data-testid=${chart}]){display:none!important}` +
            `[data-slot=${chart}-table] th{min-width:200px}`,
        });
        const height = (await page.getByTestId(chart).boundingBox())?.height ?? 0;
        const table = await page.getByTestId(chart).locator("table").boundingBox();
        expect(height, chart).toBeGreaterThan(200);
        expect(table?.height, chart).toBeGreaterThan(height);
        expect(table?.width, chart).toBeGreaterThan(320);
        const size = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          scrollHeight: document.documentElement.scrollHeight,
        }));
        expect(size, chart).toEqual({ scrollWidth: 320, scrollHeight: Math.round(height) });
      }
    });

    test("a progress bar fills to its value, and an indeterminate one slides unless motion is reduced", async ({
      page,
    }) => {
      await open(page, host);
      const track = page.getByTestId("progress").locator("[data-slot=progress-track]");
      const fill = page.getByTestId("progress").locator("[data-slot=progress-indicator]");
      const sliding = page
        .getByTestId("progress-indeterminate")
        .locator("[data-slot=progress-indicator]");
      const width = (el: typeof fill) => el.evaluate((node) => node.getBoundingClientRect().width);
      const trackWidth = await width(track);
      expect(Math.abs((await width(fill)) - trackWidth * 0.6)).toBeLessThanOrEqual(1);
      // getAnimations() proves the keyframes exist: animation-name is set even when they don't.
      expect(await sliding.evaluate((el) => el.getAnimations().length)).toBe(1);
      expect(Math.abs((await width(sliding)) - trackWidth * 0.4)).toBeLessThanOrEqual(1);
      await page.emulateMedia({ reducedMotion: "reduce" });
      expect(await sliding.evaluate((el) => el.getAnimations().length)).toBe(0);
      expect(Math.abs((await width(sliding)) - trackWidth)).toBeLessThanOrEqual(1);
      expect(await sliding.evaluate((el) => getComputedStyle(el).opacity)).toBe("0.7");
    });

    test("an indeterminate progress bar slides from the inline start to the inline end", async ({
      page,
    }) => {
      await open(page, host);
      /** Pauses the bar at the start and near the end of its slide and reports where it is, against its track. */
      const slide = async (testId: string) => {
        const root = page.getByTestId(testId);
        const track = await root.locator("[data-slot=progress-track]").boundingBox();
        const ends = await root.locator("[data-slot=progress-indicator]").evaluate((el) => {
          const animation = el.getAnimations()[0] as CSSAnimation;
          animation.pause();
          const at = (time: number) => {
            animation.currentTime = time;
            const box = el.getBoundingClientRect();
            return { left: box.left, right: box.right };
          };
          return { start: at(0), end: at(1499) };
        });
        return { track: track as NonNullable<typeof track>, ...ends };
      };
      const ltr = await slide("progress-indeterminate");
      // It begins clear of the track's left edge, and ends clear of its right edge.
      expect(ltr.start.right).toBeLessThanOrEqual(ltr.track.x + 2);
      expect(ltr.end.left).toBeGreaterThanOrEqual(ltr.track.x + ltr.track.width - 2);
      const rtl = await slide("progress-indeterminate-rtl");
      // In a right-to-left page the inline start is the right edge: it runs the other way.
      expect(rtl.start.left).toBeGreaterThanOrEqual(rtl.track.x + rtl.track.width - 2);
      expect(rtl.end.right).toBeLessThanOrEqual(rtl.track.x + 2);
      await page.emulateMedia({ reducedMotion: "reduce" });
      const still = page
        .getByTestId("progress-indeterminate-rtl")
        .locator("[data-slot=progress-indicator]");
      expect(await still.evaluate((el) => el.getAnimations().length)).toBe(0);
    });

    test("a spinner spins and a skeleton pulses, and both hold still under reduced motion", async ({
      page,
    }) => {
      await open(page, host);
      const spinner = page.getByTestId("spinner").locator("svg");
      const skeleton = page.getByTestId("skeleton");
      const running = (el: typeof spinner) => el.evaluate((node) => node.getAnimations().length);
      expect(await running(spinner)).toBe(1);
      expect(await running(skeleton)).toBe(1);
      await page.emulateMedia({ reducedMotion: "reduce" });
      expect(await running(spinner)).toBe(0);
      expect(await running(skeleton)).toBe(0);
    });

    test("a drawer follows Base UI's swipe variables", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, host);
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      await page.getByTestId("drawer-trigger").click();
      const popup = page.locator("[data-slot=drawer-content]");
      const backdrop = page.locator("[data-slot=drawer-backdrop]");
      await expect(popup).toBeVisible();
      // Settled: no starting-style transform and a fully opaque backdrop.
      await expect(backdrop).toHaveCSS("opacity", "1");
      const left = (await popup.boundingBox())?.x ?? 0;
      await popup.evaluate((el) => el.style.setProperty("--drawer-swipe-movement-x", "40px"));
      await backdrop.evaluate((el) => el.style.setProperty("--drawer-swipe-progress", "0.5"));
      await expect(async () => {
        expect((await popup.boundingBox())?.x).toBe(left + 40);
      }).toPass();
      await expect(backdrop).toHaveCSS("opacity", "0.5");
    });

    test("a line chart stretches to its container without distorting its lines", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await open(page, host);
      const root = page.getByTestId("line-chart");
      const plot = root.locator("[data-slot=line-chart-plot]");
      const svg = root.locator("[data-slot=line-chart-svg]");
      const [container, plotBox, svgBox] = await Promise.all([
        root.boundingBox(),
        plot.boundingBox(),
        svg.boundingBox(),
      ]);
      expect(container && plotBox && svgBox).toBeTruthy();
      for (const side of ["x", "y", "width", "height"] as const) {
        expect(Math.abs((svgBox?.[side] ?? 0) - (plotBox?.[side] ?? 1e9))).toBeLessThanOrEqual(0.5);
      }
      expect(
        Math.abs(
          (plotBox?.x ?? 0) +
            (plotBox?.width ?? 0) -
            ((container?.x ?? 0) + (container?.width ?? 0)),
        ),
      ).toBeLessThanOrEqual(0.5);
      const lines = await root.locator("[data-slot=line-chart-line]").evaluateAll((els) =>
        els.map((el) => ({
          vectorEffect: getComputedStyle(el).vectorEffect,
          strokeWidth: getComputedStyle(el).strokeWidth,
        })),
      );
      expect(lines).toHaveLength(2);
      for (const line of lines) {
        expect(line).toEqual({ vectorEffect: "non-scaling-stroke", strokeWidth: "2px" });
      }
      const axis = (await root.locator("[data-slot=line-chart-x-axis]").boundingBox()) as {
        x: number;
        width: number;
      };
      const labels = await root
        .locator("[data-slot=line-chart-x-label]")
        .evaluateAll((els) =>
          els
            .filter((el) => getComputedStyle(el).visibility === "visible")
            .map((el) => el.getBoundingClientRect()),
        );
      expect(labels.length).toBeGreaterThan(1);
      for (const label of labels) {
        expect(label.left).toBeGreaterThanOrEqual(axis.x - 0.5);
        expect(label.right).toBeLessThanOrEqual(axis.x + axis.width + 0.5);
      }
    });

    for (const resizeObserver of ["live", "inert"] as const) {
      test(`chart labels never overlap or leave the chart, at 320, 576 and 1280px, in any font (${resizeObserver})`, async ({
        page,
      }) => {
        for (const width of [320, 576, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          await open(page, host, { resizeObserver });
          for (const id of ["line-chart", "bar-chart", "bar-chart-days"]) {
            const chart = id === "line-chart" ? id : "bar-chart";
            const root = page.getByTestId(id);
            const axis = root.locator(`[data-slot=${chart}-x-axis]`);
            if (resizeObserver === "live") await expect(axis).toHaveAttribute("data-measured", "");
            const axisBox = (await axis.boundingBox()) as { x: number; width: number };
            const labels = await root.locator(`[data-slot=${chart}-x-label]`).evaluateAll((els) =>
              els
                // What a person sees, whatever its attributes say.
                .filter((el) => getComputedStyle(el).visibility === "visible")
                .map((el) => {
                  const box = el.getBoundingClientRect();
                  return {
                    left: box.left,
                    right: box.right,
                    cut: el.scrollWidth > el.clientWidth + 1,
                  };
                })
                .sort((a, b) => a.left - b.left),
            );
            expect(labels.length, `${id} at ${width}px`).toBeGreaterThan(1);
            for (const [i, label] of labels.entries()) {
              const next = labels[i + 1];
              if (next)
                expect(label.right, `${id} label ${i} at ${width}px`).toBeLessThanOrEqual(
                  next.left + 0.5,
                );
              expect(label.left).toBeGreaterThanOrEqual(axisBox.x - 0.5);
              expect(label.right).toBeLessThanOrEqual(axisBox.x + axisBox.width + 0.5);
              if (resizeObserver === "live") expect(label.cut, `${id} label ${i} cut`).toBe(false);
            }
            const ticks = await root
              .locator(`[data-slot=${chart}-tick]`)
              .evaluateAll((els) => els.map((el) => el.scrollWidth <= el.clientWidth));
            expect(ticks.length).toBeGreaterThan(1);
            expect(ticks.every(Boolean), `${id} ticks at ${width}px`).toBe(true);
            // Still unmeasured by now, so the observer really is inert, and the labels above are the server's.
            if (resizeObserver === "inert") await expect(axis).not.toHaveAttribute("data-measured");
          }
        }
      });

      test(`a column chart's long labels stay inside its axis on a 320px phone, hidden ones too (${resizeObserver})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        await open(page, host, { resizeObserver });
        const axis = page
          .getByTestId("bar-chart-long-labels")
          .locator("[data-slot=bar-chart-x-axis]");
        if (resizeObserver === "live") await expect(axis).toHaveAttribute("data-measured", "");
        const { left, right, labels } = await axis.evaluate((el) => {
          const edges = (node: Element) => {
            const box = node.getBoundingClientRect();
            return { left: box.left, right: box.right };
          };
          return { ...edges(el), labels: Array.from(el.children, edges) };
        });
        expect(labels).toHaveLength(13);
        for (const [i, label] of labels.entries()) {
          expect(label.left, `label ${i}`).toBeGreaterThanOrEqual(left - 0.5);
          expect(label.right, `label ${i}`).toBeLessThanOrEqual(right + 0.5);
        }
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true);
      });
    }

    test("the data cursor takes one tab stop, rings the plot, and its tooltip stays inside the plot from the first point to the last", async ({
      page,
    }) => {
      for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await open(page, host);
        await page.keyboard.press("Escape");
        const root = page.getByTestId("line-chart");
        const plot = root.locator("[data-slot=line-chart-plot]");
        const tooltip = root.locator("[data-slot=line-chart-tooltip]");
        await tabTo(page, root.getByRole("slider"));
        expect((await ring(plot)).ringAlpha).toBe(1);
        for (const key of ["Home", "ArrowRight", "End"]) {
          await page.keyboard.press(key);
          await expect(tooltip).toBeVisible();
          const [inner, outer] = await Promise.all([tooltip.boundingBox(), plot.boundingBox()]);
          expect(inner && outer, `${key} at ${width}px`).toBeTruthy();
          expect(inner?.x ?? 0).toBeGreaterThanOrEqual((outer?.x ?? 0) - 0.5);
          expect((inner?.x ?? 0) + (inner?.width ?? 0)).toBeLessThanOrEqual(
            (outer?.x ?? 0) + (outer?.width ?? 0) + 0.5,
          );
          expect(inner?.y ?? 0).toBeGreaterThanOrEqual((outer?.y ?? 0) - 0.5);
          expect((inner?.y ?? 0) + (inner?.height ?? 0)).toBeLessThanOrEqual(
            (outer?.y ?? 0) + (outer?.height ?? 0) + 0.5,
          );
        }
        await page.keyboard.press("Escape");
        await expect(tooltip).toBeHidden();
        await page.keyboard.press("Tab");
        expect(await root.evaluate((el) => el.contains(document.activeElement))).toBe(false);
      }
    });

    test("bars rise from the zero line, and a negative bar hangs below it", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await open(page, host);
      for (const [chart, count, negatives] of [
        ["bar-chart", 24, 1],
        // Eleven months of refunds, each less than a pixel tall but for its border.
        ["bar-chart-three-series", 35, 11],
      ] as const) {
        const root = page.getByTestId(chart);
        const zero = await root
          .locator("[data-slot=bar-chart-grid] [data-zero]")
          .evaluate((line) => {
            const box = line.getBoundingClientRect();
            return box.top + box.height / 2;
          });
        const bars = await root.locator("[data-slot=bar-chart-bar]").evaluateAll((els) =>
          els.map((el) => {
            const box = el.getBoundingClientRect();
            return { sign: el.getAttribute("data-sign"), top: box.top, bottom: box.bottom };
          }),
        );
        expect(bars).toHaveLength(count);
        expect(bars.filter((bar) => bar.sign === "negative")).toHaveLength(negatives);
        for (const [i, bar] of bars.entries()) {
          if (bar.sign === "negative") {
            expect(Math.abs(bar.top - zero), `${chart} bar ${i}`).toBeLessThanOrEqual(1);
            expect(bar.bottom, `${chart} bar ${i}`).toBeGreaterThan(zero + 1);
          } else {
            expect(Math.abs(bar.bottom - zero), `${chart} bar ${i}`).toBeLessThanOrEqual(1);
            expect(bar.top, `${chart} bar ${i}`).toBeLessThan(zero - 1);
          }
        }
      }
    });

    test("three series' bars are all one width on a 320px phone, and no group reaches the next", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      const groups = await page
        .getByTestId("bar-chart-three-series")
        .locator("[data-slot=bar-chart-group]")
        .evaluateAll((els) =>
          els.map((group) =>
            Array.from(group.querySelectorAll("[data-slot=bar-chart-bar]"), (bar) => {
              const { left, right, width } = bar.getBoundingClientRect();
              return { left, right, width };
            }),
          ),
        );
      // June's refunds are missing, and the two bars beside their place are no wider.
      expect(groups.map((bars) => bars.length)).toEqual([3, 3, 3, 3, 3, 2, 3, 3, 3, 3, 3, 3]);
      const widths = groups.flat().map((bar) => bar.width);
      expect(Math.min(...widths)).toBeGreaterThanOrEqual(2);
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(0.1);
      for (const [i, bars] of groups.slice(1).entries()) {
        const before = groups[i]?.at(-1)?.right as number;
        expect(bars[0]?.left, `group ${i + 1}`).toBeGreaterThan(before + 1);
      }
    });

    test("horizontal bar labels wrap on a 320px phone, and every value stays visible", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      const root = page.getByTestId("bar-chart-horizontal");
      const container = (await root.boundingBox()) as { x: number; width: number };
      const rows = await root.locator("[data-slot=bar-chart-row]").evaluateAll((els) =>
        els.map((row) => {
          const label = row.querySelector("[data-slot=bar-chart-row-label]") as HTMLElement;
          const value = row.querySelector("[data-slot=bar-chart-value]") as HTMLElement;
          const [outer, inner] = [row.getBoundingClientRect(), label.getBoundingClientRect()];
          return {
            name: label.textContent?.slice(0, 20),
            scrollWidth: label.scrollWidth,
            clientWidth: label.clientWidth,
            insideRow:
              inner.left >= outer.left - 0.5 &&
              inner.right <= outer.right + 0.5 &&
              inner.top >= outer.top - 0.5 &&
              inner.bottom <= outer.bottom + 0.5,
            value: value.textContent,
            valueRight: value.getBoundingClientRect().right,
          };
        }),
      );
      expect(rows.map((row) => row.value)).toEqual(["1,840", "1,210", "870", "460", "95"]);
      for (const row of rows) {
        expect(row.scrollWidth, row.name).toBeLessThanOrEqual(row.clientWidth + 1);
        expect(row.insideRow, row.name).toBe(true);
        expect(row.valueRight, row.name).toBeLessThanOrEqual(container.x + container.width + 0.5);
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    });

    test("horizontal bars start at one zero point and draw to one scale, however wide their values", async ({
      page,
    }) => {
      for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await open(page, host);
        const rows = await page
          .getByTestId("bar-chart-horizontal")
          .locator("[data-slot=bar-chart-row]")
          .evaluateAll((els) =>
            els.map((row) => {
              const bar = row.querySelector("[data-slot=bar-chart-bar]") as HTMLElement;
              const value = row.querySelector("[data-slot=bar-chart-value]") as HTMLElement;
              const box = bar.getBoundingClientRect();
              return {
                left: box.left,
                width: box.width,
                value: Number(value.textContent?.replace(",", "")),
              };
            }),
          );
        const [longest] = rows as [(typeof rows)[number]];
        expect(rows).toHaveLength(5);
        expect(longest.width).toBeGreaterThan(100);
        for (const row of rows) {
          const share = row.value / longest.value;
          expect(Math.abs(row.left - longest.left), `${row.value} at ${width}px`).toBeLessThan(0.5);
          expect(
            Math.abs(row.width - longest.width * share),
            `${row.value} at ${width}px`,
          ).toBeLessThan(0.5);
        }
      }
    });

    test("horizontal labels sit beside the bars from 28rem of the chart's own width, and above them when it is narrower", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await open(page, host);
      const root = page.getByTestId("bar-chart-horizontal");
      for (const width of [447, 448]) {
        await root.evaluate((el, width) => {
          el.style.width = `${width}px`;
        }, width);
        const rows = await root.locator("[data-slot=bar-chart-row]").evaluateAll((els) =>
          els.map((row) => {
            const [label, bar, value] = ["row-label", "bar", "value"].map(
              (part) => row.querySelector(`[data-slot=bar-chart-${part}]`) as HTMLElement,
            ) as [HTMLElement, HTMLElement, HTMLElement];
            const digits = document.createRange();
            digits.selectNodeContents(value);
            return {
              name: value.textContent as string,
              label: label.getBoundingClientRect().toJSON() as DOMRect,
              bar: bar.getBoundingClientRect().toJSON() as DOMRect,
              // How far the digits end from the row's end.
              gap: row.getBoundingClientRect().right - digits.getBoundingClientRect().right,
              numerals: getComputedStyle(value).fontVariantNumeric,
            };
          }),
        );
        expect(rows).toHaveLength(5);
        for (const { name, label, bar, gap, numerals } of rows) {
          if (width < 448) {
            expect(label.bottom, name).toBeLessThanOrEqual(bar.top + 0.5);
            expect(Math.abs(label.left - bar.left), name).toBeLessThan(0.5);
          } else {
            expect(label.right, name).toBeLessThan(bar.left);
            expect(label.width, name).toBeGreaterThanOrEqual(96);
            expect(label.width, name).toBeLessThanOrEqual(192.5);
          }
          expect(Math.abs(gap), name).toBeLessThan(0.5);
          expect(numerals, name).toBe("tabular-nums");
        }
      }
    });

    test("horizontal bars end or start at zero, however small the loss", async ({ page }) => {
      // On a phone the smallest losses are under a pixel long, but for their borders.
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      const bars = await page
        .getByTestId("bar-chart-horizontal-losses")
        .locator("[data-slot=bar-chart-bar]")
        .evaluateAll((els) =>
          els.map((el) => {
            const { left, right } = el.getBoundingClientRect();
            return { negative: el.getAttribute("data-sign") === "negative", left, right };
          }),
        );
      expect(bars.map((bar) => bar.negative)).toEqual([false, false, true, true, true, false]);
      const zero = bars[0]?.left as number;
      for (const [i, bar] of bars.entries()) {
        expect(Math.abs((bar.negative ? bar.right : bar.left) - zero), `bar ${i}`).toBeLessThan(
          0.5,
        );
        expect(bar.right - bar.left, `bar ${i}`).toBeGreaterThan(0);
      }
    });

    test("horizontal values keep their own order on a right-to-left page", async ({ page }) => {
      await open(page, host);
      const root = page.getByTestId("bar-chart-horizontal-losses");
      await root.evaluate((el) => {
        el.dir = "rtl";
      });
      // Each value as it reads from left to right: the page would turn "-40" into "40-".
      const drawn = await root.locator("[data-slot=bar-chart-value]").evaluateAll((els) =>
        els.map((el) => {
          const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          // The value comes last, after its series' name.
          while (texts.nextNode());
          const node = texts.currentNode as Text;
          const chars = Array.from(node.data, (char, i) => {
            const range = document.createRange();
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            return { char, x: range.getBoundingClientRect().x };
          });
          const read = chars.sort((a, b) => a.x - b.x).map(({ char }) => char);
          return read.join("");
        }),
      );
      expect(drawn).toEqual(["12,400", "9,800", "-40", "-60", "-2,800", "1,900"]);
    });

    test("a bar chart's bars print with background graphics off", async ({ page }) => {
      await open(page, host);
      // They are backgrounds, which browsers leave out of print unless asked for the exact colours.
      const bars = await page
        .locator("[data-slot=bar-chart-bar]")
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).printColorAdjust));
      expect([...new Set(bars)]).toEqual(["exact"]);
    });

    test("a bar chart's series differ by fill in forced-colours mode: solid, hollow and striped", async ({
      page,
    }) => {
      await open(page, host);
      const january = page
        .getByTestId("bar-chart-three-series")
        .locator("[data-slot=bar-chart-group]")
        .first();
      for (const colorScheme of ["light", "dark"] as const) {
        await page.emulateMedia({ forcedColors: "active", colorScheme });
        const ink = await canvasText(page);
        const fills = await january.evaluate(
          (group, ink) =>
            Array.from(group.children, (bar) => {
              const s = getComputedStyle(bar);
              return { solid: s.backgroundColor === ink, striped: s.backgroundImage.includes(ink) };
            }),
          ink,
        );
        expect(fills, `${colorScheme} palette`).toEqual([
          { solid: true, striped: false },
          { solid: false, striped: false },
          { solid: false, striped: true },
        ]);
      }
    });

    test("a bar chart's zero line shows in a forced palette that doesn't match the page's theme", async ({
      page,
    }) => {
      await open(page, host);
      const zero = page.getByTestId("bar-chart").locator("[data-slot=bar-chart-grid] [data-zero]");
      // The page is light, and its own near-black line would be lost on a dark palette.
      for (const colorScheme of ["light", "dark"] as const) {
        await page.emulateMedia({ forcedColors: "active", colorScheme });
        await expect(zero).toHaveCSS("stroke", await canvasText(page));
      }
    });

    test("marks stay visible in forced-colours mode", async ({ page }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await open(page, host);
      // Forced colours drop backgrounds, so a bar shows by its border.
      const borders = await page.locator("[data-slot=bar-chart-bar]").evaluateAll((els) =>
        els.map((el) => {
          const s = getComputedStyle(el);
          return { style: s.borderTopStyle, width: Number.parseFloat(s.borderTopWidth) };
        }),
      );
      expect(borders.length).toBeGreaterThan(0);
      for (const [i, border] of borders.entries()) {
        expect(border.style, `bar ${i}`).toBe("solid");
        expect(border.width, `bar ${i}`).toBeGreaterThanOrEqual(1);
      }
      const canvas = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.style.backgroundColor = "Canvas";
        document.body.append(probe);
        const { backgroundColor } = getComputedStyle(probe);
        probe.remove();
        return backgroundColor;
      });
      const strokes = await page
        .getByTestId("line-chart")
        .locator("[data-slot=line-chart-line]")
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).stroke));
      expect(strokes).toHaveLength(2);
      for (const stroke of strokes) {
        expect(stroke).not.toBe("none");
        expect(stroke).not.toBe(canvas);
      }
    });

    test("charts change at once under reduced motion", async ({ page }) => {
      await open(page, host);
      const bar = page.getByTestId("bar-chart").locator("[data-slot=bar-chart-bar]").first();
      await expect(bar).toHaveCSS("transition-property", "height, bottom");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(bar).toHaveCSS("transition-property", "none");
    });

    test("a donut's ring stays round, with its legend beside it when wide and below it when narrow", async ({
      page,
    }) => {
      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await open(page, host);
        const box = (part: string) =>
          boxOf(page.getByTestId("donut-chart").locator(`[data-slot=donut-chart-${part}]`));
        const [ring, svg, centre, legend] = await Promise.all([
          box("ring"),
          box("svg"),
          box("center"),
          box("legend"),
        ]);
        expect(Math.abs(svg.width - svg.height), `at ${width}px`).toBeLessThanOrEqual(0.5);
        // The total sits in the middle of the ring: an inline svg would leave a gap below itself.
        const offCentre = centre.y + centre.height / 2 - (svg.y + svg.height / 2);
        expect(Math.abs(offCentre), `at ${width}px`).toBeLessThanOrEqual(0.5);
        if (width === 1280) expect(legend.x).toBeGreaterThanOrEqual(ring.x + ring.width);
        else expect(legend.y).toBeGreaterThanOrEqual(ring.y + ring.height);
      }
    });

    /** Where each line of an element's first text is drawn. Runs in the page. */
    const linesOf = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(
        document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Node,
      );
      return Array.from(range.getClientRects(), ({ left, right, top, bottom }) => ({
        left,
        right,
        top,
        bottom,
      }));
    };

    test("a donut's long name wraps in its legend, and its long total stays inside its ring", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await open(page, host);
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      const root = page.getByTestId("donut-chart-long");
      const names = root.locator("[data-slot=donut-chart-row] > th");
      const centre = root.locator("[data-slot=donut-chart-center]");
      const total = centre.locator("> :first-child");
      const label = centre.locator("> :last-child");
      const hiddenHeight = (el: Element) => el.scrollHeight - el.clientHeight;
      // The chart's own widths: two with the legend below the ring, then two with it beside.
      for (const width of [240, 380, 384, 1200]) {
        await root.evaluate((el, px) => {
          el.style.width = `${px}px`;
        }, width);
        const [chart, ring, legend, long, short] = await Promise.all([
          boxOf(root),
          boxOf(root.locator("[data-slot=donut-chart-ring]")),
          boxOf(root.locator("[data-slot=donut-chart-legend]")),
          boxOf(names.first()),
          boxOf(names.last()),
        ]);
        expect(legend.x, `at ${width}px`).toBeGreaterThanOrEqual(chart.x - 0.5);
        expect(legend.x + legend.width, `at ${width}px`).toBeLessThanOrEqual(
          chart.x + chart.width + 0.5,
        );
        expect(ring.width, `at ${width}px`).toBeGreaterThan(96);
        // From 24rem, 384px, the legend sits beside the ring.
        if (width < 384)
          expect(legend.y, `at ${width}px`).toBeGreaterThanOrEqual(ring.y + ring.height);
        else expect(legend.x, `at ${width}px`).toBeGreaterThanOrEqual(ring.x + ring.width);
        // With room beside the ring, the long name takes it before it wraps.
        if (width === 1200) expect(long.width).toBeGreaterThan(chart.width / 2);
        // A wrapped name's lines start together, where a header cell would centre them.
        const starts = (await names.first().evaluate(linesOf)).map((line) => Math.round(line.left));
        expect(new Set(starts).size, `at ${width}px`).toBe(1);
        // Beside the ring, a word that fits stays whole: one line is 24px tall, and two are 40px.
        if (width >= 384) expect(short.height, `at ${width}px`).toBeLessThan(32);
        // The hole reaches 32% of the ring's width from its middle, and so may the corners of each line.
        const [x, y] = [ring.x + ring.width / 2, ring.y + ring.height / 2];
        const lines = [...(await total.evaluate(linesOf)), ...(await label.evaluate(linesOf))];
        const corners = lines.map(({ left, right, top, bottom }) =>
          Math.hypot(Math.max(x - left, right - x), Math.max(y - top, bottom - y)),
        );
        expect(Math.max(...corners), `at ${width}px`).toBeLessThanOrEqual(ring.width * 0.32 + 0.5);
        // No other part shows the total's label, so none of it is cut.
        expect(await label.evaluate(hiddenHeight), `at ${width}px`).toBeLessThanOrEqual(1);
      }
      // The legend shows a hovered name whole, so the centre cuts it to two lines.
      await names.first().hover();
      await expect(centre).toContainText("67%");
      expect(await label.evaluate(hiddenHeight)).toBeGreaterThan(1);
    });

    test("a donut's total follows the theme's type scale", async ({ page }) => {
      await open(page, host);
      const root = page.getByTestId("donut-chart");
      const total = root.locator("[data-slot=donut-chart-center] > *").first();
      await expect(total).toHaveCSS("font-size", "24px");
      await root.evaluate((el) => {
        el.style.setProperty("--text-2xl", "28px");
      });
      await expect(total).toHaveCSS("font-size", "28px");
    });

    test("a donut's names stay whole beside a missing value's long text", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await open(page, host);
      const root = page.getByTestId("donut-chart-missing");
      const names = root.locator("[data-slot=donut-chart-row] > th");
      const values = root.locator("[data-slot=donut-chart-row] > td:nth-child(2)");
      // With room, the text keeps to one line too.
      expect(await values.nth(1).evaluate(linesOf)).toHaveLength(1);
      await root.evaluate((el) => {
        el.style.width = "240px";
      });
      for (const i of [0, 1, 2]) expect(await names.nth(i).evaluate(linesOf)).toHaveLength(1);
      const text = await values.nth(1).evaluate(linesOf);
      expect(text.length).toBeGreaterThan(1);
      // Its longest word breaks, so the text ends where the numbers do.
      const ends = [text, await values.nth(0).evaluate(linesOf)].map((lines) =>
        Math.max(...lines.map((line) => line.right)),
      );
      expect(Math.abs((ends[0] as number) - (ends[1] as number))).toBeLessThanOrEqual(1);
    });

    test("a donut's numbers keep their own order on a right-to-left page", async ({ page }) => {
      await open(page, host);
      const root = page.getByTestId("donut-chart-missing");
      await root.evaluate((el) => {
        el.dir = "rtl";
      });
      // Each number as it reads from left to right: the page would turn "-700 €" into "€ 700-".
      const drawn = await root
        .locator("[data-slot=donut-chart-center] > :first-child, [data-slot=donut-chart-row] > td")
        .evaluateAll((els) =>
          els.map((el) => {
            const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode();
            const chars = Array.from(node?.textContent ?? "", (char, i) => {
              const range = document.createRange();
              range.setStart(node as Node, i);
              range.setEnd(node as Node, i + 1);
              return { char, x: range.getBoundingClientRect().x };
            });
            const read = chars.sort((a, b) => a.x - b.x).map(({ char }) => char);
            return read.join("").replace(/\s/g, " ");
          }),
        );
      expect(drawn.filter((text) => /\d/.test(text))).toEqual([
        "4.200 €",
        "4.200 €",
        "100 %",
        "-700 €",
      ]);
    });

    test("a donut's empty text wraps inside its chart, with every line centred", async ({
      page,
    }) => {
      await open(page, host);
      const root = page.getByTestId("donut-chart-empty");
      await root.evaluate((el) => {
        el.style.width = "240px";
      });
      const body = root.locator("[data-slot=donut-chart-body]");
      const [box, lines] = await Promise.all([boxOf(body), body.evaluate(linesOf)]);
      expect(lines.length).toBeGreaterThan(1);
      for (const { left, right } of lines) {
        expect(right - left).toBeLessThanOrEqual(box.width + 0.5);
        expect(Math.abs((left + right) / 2 - (box.x + box.width / 2))).toBeLessThanOrEqual(1);
      }
    });

    test("a donut shows the segment under the pointer in its centre", async ({ page }) => {
      await open(page, host);
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dialog")).toBeHidden();
      const root = page.getByTestId("donut-chart");
      const svg = root.locator("[data-slot=donut-chart-svg]");
      const segments = root.locator("[data-slot=donut-chart-segment]");
      const centre = root.locator("[data-slot=donut-chart-center]");
      await svg.scrollIntoViewIfNeeded();
      const box = await boxOf(svg);
      // In percent of the ring's box: Search holds 3 o'clock, and Direct 6 o'clock.
      const moveTo = (x: number, y: number) =>
        page.mouse.move(box.x + (box.width * x) / 100, box.y + (box.height * y) / 100);
      await moveTo(91, 50);
      await expect(centre).toHaveText("47%Search");
      await expect(segments.nth(0)).toHaveCSS("opacity", "1");
      await expect(segments.nth(1)).toHaveCSS("opacity", "0.35");
      await moveTo(50, 91);
      await expect(centre).toHaveText("29%Direct");
      await moveTo(50, 50);
      await expect(centre).toHaveText("9,000Total");
    });

    test("a donut's legend shows each segment's own colour", async ({ page }) => {
      await open(page, host);
      const root = page.getByTestId("donut-chart");
      const strokes = await root
        .locator("[data-slot=donut-chart-segment]")
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).stroke));
      const swatches = await root
        .locator("[data-slot=donut-chart-swatch]")
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor));
      expect(new Set(strokes).size).toBe(4);
      expect(swatches).toEqual(strokes);
    });

    test("a donut's swatches print with background graphics off", async ({ page }) => {
      await open(page, host);
      // They are backgrounds, which browsers leave out of print unless asked for the exact colours.
      const swatches = await page
        .getByTestId("donut-chart")
        .locator("[data-slot=donut-chart-swatch]")
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).printColorAdjust));
      expect(swatches).toEqual(Array(4).fill("exact"));
    });

    test("marks stay visible in forced-colours mode (donut)", async ({ page }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await open(page, host);
      const [canvas, canvasText] = await page.evaluate(() =>
        ["Canvas", "CanvasText"].map((colour) => {
          const probe = document.createElement("div");
          probe.style.color = colour;
          document.body.append(probe);
          const computed = getComputedStyle(probe).color;
          probe.remove();
          return computed;
        }),
      );
      expect(canvasText).not.toBe(canvas);
      const donut = page.getByTestId("donut-chart");
      const segments = await donut
        .locator("[data-slot=donut-chart-segment]")
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).stroke));
      expect(segments).toEqual(Array(4).fill(canvasText));
      // The mode paints over backgrounds, so a swatch is its border.
      const borders = await donut
        .locator("[data-slot=donut-chart-swatch]")
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).borderTopWidth));
      expect(borders).toEqual(Array(4).fill("1px"));
    });

    test("charts change at once under reduced motion (donut)", async ({ page }) => {
      await open(page, host);
      const segment = page
        .getByTestId("donut-chart")
        .locator("[data-slot=donut-chart-segment]")
        .first();
      await expect(segment).toHaveCSS(
        "transition-property",
        "stroke-dasharray, stroke-dashoffset, opacity",
      );
      await expect(segment).toHaveCSS("transition-duration", "0.15s");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(segment).toHaveCSS("transition-property", "none");
    });

    test("a sparkline sits in line with text at its default size", async ({ page }) => {
      await open(page, host);
      const sparkline = page.getByTestId("sparkline");
      await expect(sparkline).toHaveCSS("display", "inline-block");
      await expect(sparkline).toHaveCSS("vertical-align", "middle");
      const box = await sparkline.boundingBox();
      expect(Math.abs((box?.width ?? 0) - 96)).toBeLessThanOrEqual(0.5);
      expect(Math.abs((box?.height ?? 0) - 32)).toBeLessThanOrEqual(0.5);
    });

    test("a sparkline keeps its size in a flex row or column that is short of room", async ({
      page,
    }) => {
      await open(page, host);
      const sparkline = page.getByTestId("sparkline");
      // Its line of text, as a flex box that can't hold all three items: 24px or less is left for the text.
      for (const room of [
        { flexDirection: "row", width: "120px", height: "auto" },
        { flexDirection: "column", width: "auto", height: "40px" },
      ]) {
        await sparkline.evaluate((el, style) => {
          Object.assign((el.parentElement as HTMLElement).style, {
            display: "flex",
            whiteSpace: "nowrap",
            ...style,
          });
        }, room);
        const box = await sparkline.boundingBox();
        for (const [side, size] of [
          ["width", 96],
          ["height", 32],
        ] as const) {
          expect(
            Math.abs((box?.[side] ?? 0) - size),
            `${side} in a ${room.flexDirection}`,
          ).toBeLessThanOrEqual(0.5);
        }
      }
    });

    test("a sparkline's dot reaches its corner and stays inside it, at any size", async ({
      page,
    }) => {
      await open(page, host);
      const sparkline = page.getByTestId("sparkline");
      for (const [width, height] of [
        [96, 32],
        [64, 24],
      ] as const) {
        const off = await sparkline.evaluate(
          (el, size) => {
            el.style.width = `${size.width}px`;
            el.style.height = `${size.height}px`;
            const dot = el.querySelector("[data-slot=sparkline-dot]");
            if (!dot) throw new Error("the sparkline has no dot");
            const [outer, inner] = [el.getBoundingClientRect(), dot.getBoundingClientRect()];
            return {
              // `style` sizes it, as the docs tell people without Tailwind.
              width: outer.width - size.width,
              height: outer.height - size.height,
              right: outer.right - inner.right,
              top: inner.top - outer.top,
            };
          },
          { width, height },
        );
        for (const [side, by] of Object.entries(off)) {
          expect(Math.abs(by), `${side} at ${width} by ${height}`).toBeLessThanOrEqual(0.5);
        }
      }
    });

    test("a sparkline's line keeps its width as the drawing stretches", async ({ page }) => {
      await open(page, host);
      const line = page.getByTestId("sparkline").locator("[data-slot=sparkline-line]");
      await expect(line).toHaveCSS("stroke-width", "1.5px");
      await expect(line).toHaveCSS("vector-effect", "non-scaling-stroke");
    });

    test("a sparkline's dot and points print with background graphics off", async ({ page }) => {
      await open(page, host);
      // They are backgrounds, which browsers leave out of print unless asked for the exact colours.
      for (const slot of ["sparkline-point", "sparkline-dot"]) {
        await expect(page.getByTestId("sparkline").locator(`[data-slot=${slot}]`), slot).toHaveCSS(
          "print-color-adjust",
          "exact",
        );
      }
    });

    test("marks stay visible in forced-colours mode (sparkline)", async ({ page }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await open(page, host);
      /** A system colour, as this page computes it. */
      const system = (name: string) =>
        page.evaluate((colour) => {
          const probe = document.body.appendChild(document.createElement("span"));
          probe.style.backgroundColor = colour;
          const { backgroundColor } = getComputedStyle(probe);
          probe.remove();
          return backgroundColor;
        }, name);
      const text = await system("CanvasText");
      expect(text).not.toBe(await system("Canvas"));
      const sparkline = page.getByTestId("sparkline");
      await expect(sparkline.locator("[data-slot=sparkline-line]")).toHaveCSS("stroke", text);
      for (const slot of ["sparkline-point", "sparkline-dot"]) {
        await expect(sparkline.locator(`[data-slot=${slot}]`), slot).toHaveCSS(
          "background-color",
          text,
        );
      }
    });

    test("charts change at once under reduced motion (sparkline)", async ({ page }) => {
      await open(page, host);
      const durations = () =>
        page
          .getByTestId("sparkline")
          .locator("[data-slot]")
          .evaluateAll((els) =>
            els.map((el) => `${el.dataset.slot} ${getComputedStyle(el).transitionDuration}`),
          );
      // A sparkline never moves, so it has nothing to turn off.
      const still = ["plot", "svg", "line", "point", "dot"].map((part) => `sparkline-${part} 0s`);
      expect(await durations()).toEqual(still);
      await page.emulateMedia({ reducedMotion: "reduce" });
      expect(await durations()).toEqual(still);
    });
  });
}
