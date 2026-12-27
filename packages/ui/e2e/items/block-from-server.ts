import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { type Page, test } from "@playwright/test";
import { build, type Rolldown } from "vite";
import { appDir, repo, shared } from "../pieces/build.ts";
import { serve } from "../pieces/page.js";

interface Built {
  /** What a server sends for these props. */
  html: (props: object) => string;
  /** What the page runs to take that over. */
  script: string;
}

export interface FromServerOptions {
  props?: Readonly<Record<string, unknown>>;
  /** When React takes over the server's HTML: at once, never, or so many ms after load. Default `"now"`. */
  hydrate?: "now" | "never" | number;
  /** HTML after the block, such as a page to scroll. */
  after?: string;
  dir?: "rtl";
}

const inCapitals = (id: string) =>
  id.replace(/(?:^|-)([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());

async function bundle(
  id: string,
  code: string,
  server: boolean,
  given: string | undefined,
): Promise<string> {
  const entry = "\0entry";
  const file = join(repo, "apps", "docs", "src", "blocks", id, `${id}.tsx`);
  const own = given
    ? `import { props as given } from ${JSON.stringify(join(import.meta.dirname, given))};`
    : "const given = {};";
  const base = shared();
  const result = await build({
    ...base,
    root: import.meta.dirname,
    plugins: [
      ...(base.plugins ?? []),
      {
        name: "entry",
        resolveId: (name) => (name === entry ? name : undefined),
        load: (name) =>
          name === entry
            ? `import { ${inCapitals(id)} as Block } from ${JSON.stringify(file)};\n${own}\n${code}`
            : undefined,
      },
    ],
    ssr: { noExternal: true },
    build: {
      write: false,
      minify: false,
      ssr: server,
      rolldownOptions: {
        input: entry,
        output: { format: server ? "cjs" : "iife", codeSplitting: false },
        checks: { moduleLevelDirective: false },
      },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  return output?.output[0].code ?? "";
}

async function buildBlock(id: string, given: string | undefined): Promise<Built> {
  const server = await bundle(
    id,
    `import { createElement } from "react";
import { renderToString } from "react-dom/server";
export const html = (props) => renderToString(createElement(Block, { ...given, ...props }));`,
    true,
    given,
  );
  const module = { exports: {} as Pick<Built, "html"> };
  new Function("module", "exports", "require", server)(
    module,
    module.exports,
    createRequire(import.meta.url),
  );
  const script = await bundle(
    id,
    `import { createElement, useEffect } from "react";
import { hydrateRoot } from "react-dom/client";
const root = document.getElementById("root");
function Hydrated() {
  useEffect(() => { document.documentElement.dataset.hydrated = ""; }, []);
  return createElement(Block, { ...given, ...JSON.parse(root.dataset.props) });
}
hydrateRoot(root, createElement(Hydrated));`,
    false,
    given,
  );
  return { html: module.exports.html, script };
}

const attribute = (value: object) =>
  JSON.stringify(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * A block as a server sends it, with the stylesheet that `openPiece` has, and React taking it over later or
 * never: for what people see until then. `openPiece` draws a block in the browser alone. Call it once at
 * the top of a spec file. `given` is a file beside the spec whose `props` the block gets as well: those that no
 * JSON can hold, such as functions.
 */
export function blockFromServer(id: string, given?: string) {
  let built: Built;
  test.beforeAll(async () => {
    built = await buildBlock(id, given);
  });

  /** Opens it. `html[data-hydrated]` says when React has taken over. */
  return async function open(
    page: Page,
    { props = {}, hydrate = "now", after = "", dir }: FromServerOptions = {},
  ): Promise<void> {
    const origin = await serve(page, appDir, undefined);
    // The app asks for Tailwind's stylesheet with a script. Here it has to be there before the first frame.
    const index = readFileSync(join(appDir, "index.html"), "utf8");
    const own = /<link rel="stylesheet"[^>]*>/.exec(index)?.[0];
    const tailwind = readdirSync(join(appDir, "assets")).find((name) =>
      /^tailwind-.*\.css$/.test(name),
    );
    if (!own || !tailwind) throw new Error("The app of the pieces has no stylesheet");
    const load =
      hydrate === "never"
        ? ""
        : hydrate === "now"
          ? '<script src="/from-server.js"></script>'
          : `<script>setTimeout(()=>{const s=document.createElement("script");s.src="/from-server.js";document.body.append(s)},${hydrate})</script>`;
    await page.route(`${origin}/from-server.js`, (route) =>
      route.fulfill({ contentType: "text/javascript", body: built.script }),
    );
    await page.route(`${origin}/from-server`, (route) =>
      route.fulfill({
        contentType: "text/html; charset=utf-8",
        body:
          `<!doctype html><html lang="en"${dir ? ` dir="${dir}"` : ""}><head><base href="/"><meta charset="utf-8">` +
          `<meta name="viewport" content="width=device-width"><title>${id}</title><link rel="icon" href="data:,">` +
          `${own}<link rel="stylesheet" href="/assets/${tailwind}"></head>` +
          `<body><div id="root" data-props="${attribute(props)}">${built.html(props)}</div>${after}${load}</body></html>`,
      }),
    );
    // A script waits for the stylesheets above it, and so does the event. Without one nothing would.
    const waitUntil = hydrate === "never" ? "load" : "domcontentloaded";
    await page.goto(`${origin}/from-server`, { waitUntil });
    if (hydrate === "now") {
      await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    }
  };
}
