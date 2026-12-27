// @vitest-environment jsdom
import { randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { compile } from "tailwindcss";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { movedSections } from "../content/moved";
import { readRepo } from "../content/repo";
import { shadcnFiles } from "../content/shadcn-files";
import { OLDEST_TYPESCRIPT } from "../content/typescript";
import { type DrawnGuide, drawnGuide, throughPostcss } from "../site/drawn-guide.test-util";
import { EditProfile } from "../snippets/first-dialog";
import { DialogStill } from "./dialog-still";
import { prebuiltSize } from "./prebuilt-size";

const styles = join(import.meta.dirname, "../../../../packages/ui/src/styles");

let guide: DrawnGuide;
beforeAll(async () => {
  guide = await drawnGuide("getting-started");
});
const snippetWith = (text: string) => guide.snippetWith(text);

describe("Getting started", () => {
  it("has its six sections in order", () => {
    const headings = [...guide.page.querySelectorAll("h2[id]")];
    expect(headings.map(({ id }) => id)).toEqual([
      "copy-or-install",
      "install-the-package",
      "copy-with-the-shadcn-cli",
      "use-a-component",
      "coming-from-shadcn-ui",
      "next",
    ]);
  });

  it("has a command to copy for each way before anything else", () => {
    const first = guide.page.getElementById("copy-or-install")?.closest("section");
    const commands = [...(first?.querySelectorAll(".code > code") ?? [])];
    expect(commands.map((line) => line.textContent)).toEqual([
      "npm install glowyx-ui",
      "npx shadcn@latest add https://glowyx-ui.com/r/dialog.json",
    ]);
    const picture = first?.querySelector("[inert]");
    if (!picture) throw new Error("no picture");
    for (const line of commands)
      expect(line.compareDocumentPosition(picture) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // The READMEs on npm can't be changed, and they link here.
  it("keeps every address it ever had, once", () => {
    const stayed = ["prefix-or-v3", "one-at-a-time", "beside-shadcn-ui", "versions"];
    for (const id of [...stayed, ...Object.keys(movedSections)]) {
      expect(guide.page.querySelectorAll(`[id="${id}"]`), id).toHaveLength(1);
    }
  });

  it("leads on from the address of a section that moved", () => {
    for (const [id, to] of Object.entries(movedSections)) {
      const line = guide.page.getElementById(id);
      expect(line?.tagName).toBe("LI");
      const links = [...(line?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href"));
      expect(links.map((href) => href?.replace(/\/?(#|$)/, "/$1"))).toEqual([to]);
    }
  });

  it("makes an app's own dark: and rounded-* classes follow the theme, as it says", async () => {
    const file = (id: string) => {
      if (id === "tailwindcss")
        return createRequire(import.meta.url).resolve("tailwindcss/index.css");
      return join(styles, id.replace("glowyx-ui/", ""));
    };
    const { build } = await compile(snippetWith('@import "glowyx-ui/theme.css"'), {
      loadStylesheet: async (id, base) => ({
        path: id,
        base,
        // The variant has to come from the snippet, not from the theme.
        content: readFileSync(file(id), "utf8").replace(/^@custom-variant dark .*$/m, ""),
      }),
    });
    const css = build(["dark:underline", "rounded-lg"]);
    expect(css).toMatch(/\.dark\\:underline:where\(\.dark, \.dark \*\) \{/);
    expect(css).toMatch(/\.rounded-lg \{\s*border-radius: var\(--radius\)/);
  });

  // light-way.test.ts compiles these lines in an app: it gets what its pieces need and no more.
  it("has the command write the file that the stylesheet imports", () => {
    const { scripts } = JSON.parse(`{${snippetWith("glowyx-ui sources")}}`);
    const command = "glowyx-ui sources app/glowyx-ui.css";
    expect(scripts).toEqual({
      dev: `${command} --all && next dev`,
      build: `${command} && next build`,
    });
    expect(snippetWith("theme-only.css").trim().split("\n")).toEqual([
      '@import "tailwindcss";',
      '@import "glowyx-ui/theme-only.css";',
      '@import "./glowyx-ui.css";',
    ]);
    // An app/ beside src/ would hide src/app from Next.js.
    const section = guide.page.getElementById("only-what-you-use")?.closest("section");
    expect(section?.textContent).toContain("src/app/glowyx-ui.css in both scripts");
  });

  it("writes no weight of the theme's stylesheet by hand, which the next release would outdate", () => {
    const section = guide.page.getElementById("only-what-you-use")?.closest("section");
    expect(section?.textContent).toContain("nearly as much CSS as the prebuilt stylesheet has");
    expect(section?.textContent).not.toContain("150 kB");
  });

  it("says what the prebuilt stylesheet weighs, and nothing before there is one", () => {
    const folder = mkdtempSync(join(tmpdir(), "glowyx-size-"));
    const file = join(folder, "styles.css");
    try {
      expect(prebuiltSize(file)).toBeUndefined();
      // Random bytes don't shrink.
      writeFileSync(file, randomBytes(16_500));
      expect(prebuiltSize(file)).toBe("17 kB");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it("puts the prebuilt styles below an app's own prefixed classes", async () => {
    const { build } = await compile(snippetWith("prefix(tw)"), {
      loadStylesheet: async (id, base) => ({
        path: id,
        base,
        content:
          id === "glowyx-ui/styles.css"
            ? ".ours { padding: 20px }"
            : readFileSync(createRequire(import.meta.url).resolve("tailwindcss/index.css"), "utf8"),
      }),
    });
    const css = build(["tw:p-2", "tw:dark:underline", "tw:bg-primary"]);
    // Unlayered, ours would take padding and borders off shadcn/ui's parts. The layer is one of our
    // own, so that what an app puts in `components` wins over ours too.
    expect(css).toMatch(/@layer theme, base, glowyx,\s+components, utilities;/);
    expect(css).toMatch(/@layer glowyx \{\s*\.ours \{/);
    expect(css).toMatch(/@layer utilities \{\s*\.tw\\:p-2 \{/);
    // Its own dark: classes follow .dark, as ours do.
    expect(css).toMatch(/\.tw\\:dark\\:underline:where\(\.dark, \.dark \*\) \{/);
    expect(css).not.toContain("prefers-color-scheme");
    // "tw:bg-primary makes no CSS"
    expect(css).not.toContain("bg-primary");
  });

  // wireframe.spec.ts holds both in a browser.
  it("says what a layer of our own changes for wireframe mode and for a theme of ours", async () => {
    const theme = { kind: "theme", id: "theme-moss", title: "Moss" };
    vi.resetModules();
    vi.doMock("../lists/items", async (original) => {
      const { items } = await original<typeof import("../lists/items")>();
      return { items: [theme, ...items] };
    });
    try {
      const { page } = await drawnGuide("getting-started");
      const said = page.getElementById("prefix-or-v3")?.closest("section")?.textContent;
      const text = said?.replace(/\s+/g, " ");
      expect(text).toContain('@import "glowyx-ui/themes/theme-moss.css" layer(glowyx);');
      expect(text).toContain("grey only if they are in @layer glowyx");
    } finally {
      vi.doUnmock("../lists/items");
      vi.resetModules();
    }
  });

  it("names every component that would land on a file of shadcn/ui's", () => {
    const ours = readdirSync(join(styles, "../components/ui"))
      .filter((file) => file.endsWith(".tsx") && !file.includes(".test."))
      .map((file) => file.replace(/\.tsx$/, ""));
    const same = ours.filter((name) => shadcnFiles.includes(name));
    expect(same.length).toBeGreaterThan(24);
    const text = guide.page.getElementById("beside-shadcn-ui")?.nextElementSibling;
    expect(text?.querySelector("summary")?.textContent).toBe(`all ${same.length} by name`);
    const named = [...(text?.querySelectorAll("a") ?? [])].map(
      (a) => a.getAttribute("href")?.split("/").filter(Boolean).at(-1) ?? "",
    );
    expect(named.sort()).toEqual(same.sort());
  });

  it("shows the three aliases that components.json needs", () => {
    expect(Object.keys(JSON.parse(snippetWith('"aliases"')).aliases)).toEqual([
      "ui",
      "lib",
      "hooks",
    ]);
  });

  // Tailwind's own parser takes a line break after a variant's name, PostCSS doesn't, and Next.js
  // apps go through PostCSS. The READMEs give the same lines: front-pages.test.ts compares them.
  it("gives stylesheets that Tailwind compiles through PostCSS too", async () => {
    const sheets = guide.snippets.filter((snippet) => snippet.includes('@import "tailwindcss"'));
    expect(sheets).toHaveLength(3);
    // The one for only what an app uses goes into an app that has its dark mode already.
    expect(sheets.filter((sheet) => sheet.includes("@custom-variant dark"))).toHaveLength(2);
    for (const sheet of sheets) {
      const css = await throughPostcss(
        `${sheet}\n@source inline("dark:underline tw:dark:underline");`,
      );
      expect(css).toContain("@layer theme");
      if (sheet.includes("@custom-variant dark")) {
        expect(css).toContain("dark\\:underline:where(.dark, .dark *)");
      }
    }
  });

  it("names what TypeScript needs to find a path", () => {
    for (const name of ["bundler", "node16", "nodenext"]) expect(guide.text).toContain(name);
  });

  it("names the oldest TypeScript, which the package's job tries", () => {
    expect(guide.text).toContain(`TypeScript ${OLDEST_TYPESCRIPT} or later`);
    expect(readRepo(".github/workflows/ci.yml")).toContain(
      "- run: node scripts/package/check-typescript.ts\n",
    );
  });
});

describe("The first dialog", () => {
  afterEach(cleanup);

  it("opens from its button", async () => {
    render(<EditProfile />);
    await act(async () => void fireEvent.click(screen.getByText("Edit profile")));
    expect(screen.getByRole("dialog", { name: "Edit profile" }).textContent).toContain("Save");
  });

  it("is the one in the picture, which nobody can reach", async () => {
    render(<EditProfile />);
    await act(async () => void fireEvent.click(screen.getByText("Edit profile")));
    const real = document.querySelector('[data-slot="dialog-content"]')?.textContent;
    cleanup();

    const focused = document.activeElement;
    const { container } = render(<DialogStill />);
    const picture = container.querySelector('[data-slot="dialog-content"]');
    expect(picture?.textContent).toBe(real);
    expect(picture?.closest("[inert][aria-hidden=true]")).not.toBeNull();
    expect(container.querySelector("h1, h2, h3")).toBeNull();
    expect(document.activeElement).toBe(focused);
  });
});
