// @vitest-environment jsdom
import { readdirSync } from "node:fs";
import { join } from "node:path";
import * as glowyx from "glowyx-ui";
import { beforeAll, describe, expect, it } from "vitest";
import { items } from "../lists/items";
import { type DrawnGuide, drawnGuide } from "../site/drawn-guide.test-util";
import { guideHref, guideList } from "./guides";
import { company } from "./licence";
import { allPages } from "./pages";
import { readSnippet, recipes } from "./recipes";
import { readRepo, repoRoot } from "./repo";
import { WORDS } from "./words";

const drawn = new Map<string, DrawnGuide>();
beforeAll(async () => {
  for (const { slug } of guideList) drawn.set(guideHref(slug), await drawnGuide(slug));
}, 120_000);

const src = join(repoRoot(), "apps", "docs", "src");
const filesOf = (folder: string) => readdirSync(join(src, folder)).sort();
const snippetFiles = filesOf("snippets").filter((file) => !file.endsWith(".d.ts"));
/** The code of every guide, and the files that it comes from. */
const code = () => [
  ...[...drawn.values()].flatMap(({ snippets }) => snippets),
  ...snippetFiles.map(readSnippet),
];

/** What is wrong, as "/docs/vite/: what". */
const wrong = (find: (guide: DrawnGuide, path: string) => string[]) =>
  [...drawn].flatMap(([path, guide]) => find(guide, path).map((what) => `${path}: ${what}`));

describe("Every guide", () => {
  it("says something in every section", () => {
    expect(
      wrong(({ page }) =>
        [...page.querySelectorAll("section[aria-labelledby]")]
          .filter((section) => section.children.length < 2)
          .map((section) => section.getAttribute("aria-labelledby") ?? ""),
      ),
    ).toEqual([]);
  });

  it("gives every part an address of its own", () => {
    expect(
      wrong(({ page }) => {
        const ids = [...page.querySelectorAll("section [id]")].map(({ id }) => id);
        const twice = ids.filter((id, i) => ids.indexOf(id) !== i);
        // React names what belongs together by itself, as in "_R_1_".
        return [...twice, ...ids.filter((id) => !/^[a-z][a-z\d]*(-[a-z\d]+)*$|_R_/.test(id))];
      }),
    ).toEqual([]);
  });

  it("links to its sections in order", () => {
    for (const { page } of drawn.values()) {
      const links = [...page.querySelectorAll('nav[aria-labelledby="on-this-page"] a')];
      const headings = [...page.querySelectorAll("h2[id]")];
      expect(headings.length).toBeGreaterThan(1);
      expect(links.map((link) => [link.getAttribute("href"), link.textContent])).toEqual(
        headings.map((heading) => [`#${heading.id}`, heading.textContent]),
      );
    }
  });

  it("links only to what is there", () => {
    const there = new Set<string>(
      allPages(items)
        .filter(({ soon }) => !soon)
        .map(({ path }) => path),
    );
    expect(
      wrong(({ page }, own) =>
        [...page.querySelectorAll("a[href]")]
          .map((link) => link.getAttribute("href") ?? "")
          .filter((href) => {
            if (href.startsWith("https://") || href === WORDS) return false;
            if (href === `mailto:${company.email}`) return false;
            const [address = "", hash] = href.split("#");
            const path = address === "" ? own : address.replace(/\/?$/, "/");
            if (!there.has(path)) return true;
            const guide = drawn.get(path);
            return hash !== undefined && guide !== undefined && !guide.page.getElementById(hash);
          }),
      ),
    ).toEqual([]);
  });

  it("imports only what the package exports", () => {
    const names = code().flatMap((text) =>
      [...text.matchAll(/import \{([^}]*)\} from "glowyx-ui"/g)].flatMap(([, list = ""]) =>
        list
          .split(",")
          .map((name) => name.trim().replace(/ as \w+$/, ""))
          .filter(Boolean),
      ),
    );
    expect(names).toContain("Button");
    expect(names).toContain("DirectionProvider");
    expect(names.filter((name) => !(name in glowyx))).toEqual([]);
  });

  it("names paths that the package has", () => {
    const { exports } = JSON.parse(readRepo("packages/ui/package.json"));
    const paths = [...drawn.values(), ...snippetFiles.map((file) => ({ html: readSnippet(file) }))]
      .flatMap(({ html }) => [
        ...html.matchAll(/(?<![\w.-]\/|r\/)glowyx-ui\/([a-z][\w./-]*?)(?=\?|[<"&\s])/g),
      ])
      .map(([, path]) => `./${path}`)
      // Folders in it, which a stylesheet names by their files.
      .filter((path) => !path.startsWith("./dist/"));
    expect(paths).toContain("./button");
    expect(paths).toContain("./theme.css");
    const known = (path: string) => path in exports || /^\.\/icons\/[\w-]+$/.test(path);
    expect(paths.filter((path) => !known(path))).toEqual([]);
  });

  it("names only variables that somebody sets, or that our list has for others to set", () => {
    const sheets = ["tokens", "theme-only", "type-scale", "language-styles", "colors/teal"];
    const css = sheets.map((file) => readRepo(`packages/ui/src/styles/${file}.css`));
    const icon = readRepo("packages/ui/src/lib/create-icon.tsx");
    // Next.js gives its fonts the first two, and Tailwind the others.
    const others = ["--font-geist-sans", "--font-geist-mono", "--font-sans", "--font-mono"];
    // The options of the package's own command look the same.
    const command = readRepo("packages/ui/bin/glowyx-ui.js").match(/^ {2}--[a-z]+/gm) ?? [];
    others.push(...command.map((option) => option.trim()));
    expect(
      wrong(({ page }) => {
        const body = page.body.cloneNode(true) as HTMLElement;
        // Slider's own, which places its thumb.
        for (const script of body.querySelectorAll("script")) script.remove();
        // So do those of other commands.
        for (const element of body.querySelectorAll("pre, code")) {
          if (/^(npx|npm) /m.test(element.textContent)) element.remove();
        }
        return [...body.textContent.matchAll(/(?<![\w-])--[a-z][\w-]*/g)]
          .map(([name]) => name.replace(/-$/, ""))
          .filter((name) => !css.join().includes(`${name}: `) && !icon.includes(`var(${name},`))
          .filter((name) => ![...others, ...glowyx.tokenNames].includes(name));
      }),
    ).toEqual([]);
  });

  it("names registry items that exist", () => {
    const { items: known } = JSON.parse(readRepo("registry.json")) as { items: { name: string }[] };
    const names = new Set(known.map(({ name }) => name));
    expect(
      wrong(({ page }) =>
        [...page.querySelectorAll("pre, code")]
          .flatMap((element) => [...element.textContent.matchAll(/@glowyx\/([\w-]+)/g)])
          .map(([, name = ""]) => name)
          .filter((name) => !names.has(name)),
      ),
    ).toEqual([]);
  });

  it("counts nothing that can grow", () => {
    expect(
      wrong(({ text }) => [
        ...(text.match(/\b\d+ (components|effects|icons|templates|hooks|themes|tests)\b/g) ?? []),
      ]),
    ).toEqual([]);
  });
});

describe("The files behind the guides", () => {
  const texts = ["guides", "content"].flatMap((folder) =>
    filesOf(folder)
      .filter((file) => /\.tsx?$/.test(file) && !file.includes(".test."))
      .map((file) => readRepo(`apps/docs/src/${folder}/${file}`)),
  );

  it("are all printed", () => {
    const used = texts.flatMap((text) =>
      [...text.matchAll(/(?:file=|readSnippet\()"([^"]+)"/g)].map(([, file = ""]) => file),
    );
    expect([...new Set(used)].sort()).toEqual(snippetFiles);
  });

  it("are all recipes that a guide shows once", () => {
    const shown = texts.flatMap((text) =>
      [...text.matchAll(/<Recipe name="([\w-]+)"/g)].map(([, name = ""]) => name),
    );
    expect(shown.sort()).toEqual(Object.keys(recipes).sort());
  });
});
