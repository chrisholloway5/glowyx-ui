import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { build, type Rolldown } from "vite";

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
    build: {
      write: false,
      minify: false,
      lib: { entry: join(here, "fixture", "main.tsx"), formats: ["iife"], name: "fixture" },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  script = output?.output[0].code ?? "";
});

async function open(page: Page, host: string) {
  await page.setContent(
    `<!doctype html><html><head><style>${styles}</style><style>${host}</style></head>` +
      `<body style="font-family: Georgia, serif"><div id="root"></div></body></html>`,
  );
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

const transparent = "rgba(0, 0, 0, 0)";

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
      const group = await page
        .getByTestId("number-field")
        .locator("[data-slot=number-field-group]")
        .evaluate((el) => el.getBoundingClientRect().height);
      expect(group).toBe(40);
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

    test("an unpressed toggle has no browser fill, and a pressed one shows the accent", async ({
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

    test("the dialog fits a 320px phone screen", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, host);
      expect((await style(page, "dialog")).width).toBeLessThanOrEqual(288);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
    });
  });
}
