import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { build, type Rolldown } from "vite";

/**
 * The first example of each README, bundled as printed, on a page with the stylesheet the README
 * gives a new app: it must run, be styled and do what its own text says. Needs the package built
 * (npm run build).
 */

const here = import.meta.dirname;
const mainFile = join(here, "readme-main.tsx");
const exampleFile = join(here, "readme-example.tsx");
const main = `import { createRoot } from "react-dom/client";
import App from "./readme-example.tsx";
createRoot(document.getElementById("root")!).render(<App />);`;

/** The first code block of a language in a README. */
function firstBlock(readme: string, lang: "tsx" | "css"): string {
  const text = readFileSync(join(here, "..", "..", "..", readme), "utf8");
  const code = text.split(`\`\`\`${lang}\n`)[1]?.split("```")[0];
  if (!code) throw new Error(`${readme} has no ${lang} block`);
  return code;
}

/** Bundles the example the way an app would. Neither file exists on disk: the plugin serves both. */
async function bundle(example: string): Promise<{ script: string; styles: string }> {
  const files = new Map([
    [mainFile, main],
    [exampleFile, example],
  ]);
  const result = await build({
    configFile: false,
    logLevel: "error",
    root: here,
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    oxc: { jsx: { runtime: "automatic" } },
    plugins: [
      {
        name: "readme-example",
        enforce: "pre",
        resolveId: (id, importer) => {
          if (id === mainFile) return mainFile;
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
  const styles = bundled?.output.find((file) => file.fileName.endsWith(".css"));
  return {
    script: bundled?.output[0].code ?? "",
    styles: styles?.type === "asset" ? String(styles.source) : "",
  };
}

// "Import it once, above your own stylesheet [...] Then a class you pass with className wins over ours."
test("a class of the reader's own wins when their stylesheet comes after styles.css", async ({
  page,
}) => {
  const { script, styles } = await bundle(`import { Button } from "glowyx-ui";
import "glowyx-ui/styles.css";
export default () => <Button className="mine">Save</Button>;`);
  const own = ".mine { background: rgb(255, 0, 0); border-radius: 3px; padding: 7px; }";
  await page.setContent(
    `<!doctype html><html lang="en"><head><title>Example</title><style>${styles}</style><style>${own}</style></head><body><div id="root"></div></body></html>`,
  );
  await page.addScriptTag({ content: script });
  const button = page.getByRole("button", { name: "Save" });
  await expect(button).toHaveCSS("background-color", "rgb(255, 0, 0)");
  await expect(button).toHaveCSS("border-radius", "3px");
  await expect(button).toHaveCSS("padding", "7px");
});

for (const readme of ["README.md", "packages/ui/README.md"]) {
  test(`the first example in ${readme} runs as printed, styled`, async ({ page }) => {
    const { script, styles } = await bundle(firstBlock(readme, "tsx"));
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setContent(
      `<!doctype html><html lang="en"><head><title>Example</title><style>${firstBlock(readme, "css")}</style><style>${styles}</style></head><body><div id="root"></div></body></html>`,
    );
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
