import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { build, type Rolldown } from "vite";
import { checkReact, reactAlias } from "./react.ts";

/**
 * The first example of each README, bundled as printed, with the style imports and the stylesheet
 * the README gives a new app: it must run, be styled and do what its own text says. Needs the package built
 * (npm run build).
 */

const here = import.meta.dirname;
const mainFile = join(here, "readme-main.tsx");
const exampleFile = join(here, "readme-example.tsx");
const ownStyles = join(here, "index.css");

/** What a README gives a new app without Tailwind CSS: its first stylesheet and its first two tsx blocks. */
function given(readme: string) {
  const text = readFileSync(join(here, "..", "..", "..", readme), "utf8");
  const blocks = (lang: string) =>
    text
      .split(`\`\`\`${lang}\n`)
      .slice(1)
      .map((part) => part.split("```")[0] ?? "");
  const [css] = blocks("css");
  const [imports, example] = blocks("tsx");
  if (!css || !imports || !example) throw new Error(`${readme} has no css block or no two of tsx`);
  return { css, imports, example };
}

/**
 * Bundles the example the way an app would, with the README's imports in main.tsx where Vite's own
 * starter has its stylesheet. No file exists on disk: the plugin serves them.
 */
async function bundle({
  css,
  imports,
  example,
}: ReturnType<typeof given>): Promise<{ script: string; styles: string }> {
  const main = `import { createRoot } from "react-dom/client";
${imports}
import App from "./readme-example.tsx";
createRoot(document.getElementById("root")!).render(<App />);`;
  const files = new Map([
    [mainFile, main],
    [exampleFile, example],
    [ownStyles, css],
  ]);
  const result = await build({
    configFile: false,
    logLevel: "error",
    root: here,
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    oxc: { jsx: { runtime: "automatic" } },
    resolve: { alias: reactAlias },
    plugins: [
      {
        name: "readme-example",
        enforce: "pre",
        resolveId: (id, importer) => {
          if (id === mainFile) return mainFile;
          if (id === "./index.css") return ownStyles;
          return importer && id === "./readme-example.tsx" ? exampleFile : null;
        },
        load: (id) => files.get(join(id)) ?? null,
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: mainFile, formats: ["iife"], name: "readme" },
    },
  });
  const [bundled] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  checkReact(bundled?.output[0].code ?? "");
  const styles = bundled?.output.find((file) => file.fileName.endsWith(".css"));
  return {
    script: bundled?.output[0].code ?? "",
    styles: styles?.type === "asset" ? String(styles.source) : "",
  };
}

/** A page with nothing but the bundle's stylesheet. */
const html = (styles: string) =>
  `<!doctype html><html lang="en"><head><title>Example</title><style>${styles}</style></head><body><div id="root"></div></body></html>`;

for (const readme of ["README.md", "packages/ui/README.md"]) {
  // "Then the classes you pass with className win over ours." The reader's theme does in any order.
  test(`the reader's own theme and classes win, set up as ${readme} says`, async ({ page }) => {
    const { css, imports } = given(readme);
    const { script, styles } = await bundle({
      css: `${css}
:root { --primary: rgb(0, 100, 0); }
.mine { border-radius: 3px; padding: 7px; }`,
      imports,
      example: `import { Button } from "glowyx-ui";
export default () => <Button className="mine">Save</Button>;`,
    });
    await page.setContent(html(styles));
    await page.addScriptTag({ content: script });
    const button = page.getByRole("button", { name: "Save" });
    await expect(button).toHaveCSS("background-color", "rgb(0, 100, 0)");
    await expect(button).toHaveCSS("border-radius", "3px");
    await expect(button).toHaveCSS("padding", "7px");
  });

  test(`the first example in ${readme} runs as printed, styled`, async ({ page }) => {
    const { script, styles } = await bundle(given(readme));
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setContent(html(styles));
    await page.addScriptTag({ content: script });

    const trigger = page.getByRole("button", { name: "Open the dialog" });
    const colours = await trigger.evaluate((el) => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = "var(--primary)";
      document.body.append(probe);
      return [getComputedStyle(el).backgroundColor, getComputedStyle(probe).backgroundColor];
    });
    expect(colours[0]).toBe(colours[1]);
    expect(colours[0]).not.toBe("rgba(0, 0, 0, 0)");

    // "Press Tab and focus stays in here. Press Escape and it goes back to the button."
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "It works" });
    await expect(dialog).toBeVisible();
    for (let presses = 0; presses < 3; presses += 1) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    // "Add the class dark to <html>, and every component switches [...] So does the page"
    const shades = () =>
      page.evaluate(() =>
        [document.body, document.querySelector("button") as Element].map(
          (el) => getComputedStyle(el).backgroundColor,
        ),
      );
    const light = await shades();
    await page.locator("html").evaluate((html) => html.classList.add("dark"));
    await expect
      .poll(async () => (await shades()).filter((shade) => light.includes(shade)))
      .toEqual([]);
    expect(errors).toEqual([]);
  });
}
