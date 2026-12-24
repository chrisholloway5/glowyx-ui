import { afterEach, describe, expect, it, vi } from "vitest";
import { SITE_URL } from "../../apps/docs/src/content/site.ts";
import { pageMarkdown } from "./guide-twins.ts";

const twins = new Set(["/docs/components/menu/"]);
/** The Markdown of what stands below the opening of a page. */
const below = (html: string) =>
  pageMarkdown(
    `<header><button>Menu</button></header><main><nav>Docs</nav><header><h1>Vite</h1><p>In an app.</p></header>${html}<footer>Source</footer></main>`,
    "/docs/vite/",
    twins,
  )
    .split(`- Page: ${SITE_URL}/docs/vite/\n\n`)[1]
    ?.trimEnd();

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("a guide's page as Markdown", () => {
  it("opens with its title, its sentence and its address, without the frame of the site", () => {
    const text = pageMarkdown(
      "<main><h1>Vite</h1><p>In an app.</p><p>Go.</p></main>",
      "/docs/vite/",
      twins,
    );
    expect(text).toBe(`# Vite\n\nIn an app.\n\n- Page: ${SITE_URL}/docs/vite/\n\nGo.\n`);
    expect(below("<p>Go.</p>")).toBe("Go.");
  });

  it("keeps code as it is, with its file's name, and guesses its language", () => {
    expect(
      below(
        "<figure><figcaption>src/index.css</figcaption><pre><code><span>a {</span>\n  b: c;\n}</code></pre><button>Copy</button></figure><div><code>npm install <span>x</span></code><button>Copy</button></div>",
      ),
    ).toBe("src/index.css:\n\n```css\na {\n  b: c;\n}\n```\n\n```bash\nnpm install x\n```");
  });

  it("leads links to the Markdown of our pages, to their parts, and to other sites", () => {
    expect(
      below(
        '<p>See <a href="/docs/components/menu/">Menu</a>, <a href="#a">below</a><!-- --> and <a href="https://react.dev/">React</a>.</p>',
      ),
    ).toBe(
      `See [Menu](${SITE_URL}/docs/components/menu/index.md), [below](${SITE_URL}/docs/vite/#a) and [React](https://react.dev/).`,
    );
    // As a build for a path of some host writes it.
    vi.stubEnv("DOCS_BASE_PATH", "/preview");
    expect(below('<p><a href="/preview/docs/components/menu/">Menu</a></p>')).toBe(
      `[Menu](${SITE_URL}/docs/components/menu/index.md)`,
    );
  });

  it("writes lists, steps and tables", () => {
    expect(below("<ul><li>One <code>a</code></li><li><p>Two</p></li></ul>")).toBe(
      "- One `a`\n- Two",
    );
    expect(below("<ol><li><p>One</p><pre>npm i\nnpm t</pre></li></ol>")).toBe(
      "1. One\n\n   ```bash\n   npm i\n   npm t\n   ```",
    );
    expect(
      below(
        '<ol><li><span aria-hidden="true">1</span><h3><span>Step 1: </span>Install</h3><p>Now.</p></li></ol>',
      ),
    ).toBe("### Step 1: Install\n\nNow.");
    expect(
      below(
        "<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>a | b</td><td><p>c</p><p>d</p></td></tr></tbody></table>",
      ),
    ).toBe("| A | B |\n| --- | --- |\n| a \\| b | c d |");
  });

  it("says what is closed: every panel under the name of its tab, and a list inside a sentence", () => {
    expect(
      below(
        '<div role="tablist"><button id="t">npm</button></div><div role="tabpanel" aria-labelledby="t" hidden><p>Run it.</p></div>',
      ),
    ).toBe("**npm**\n\nRun it.");
    expect(
      below(
        "<div>In <details><summary>all 30</summary><a href='https://a.b/'>A</a></details>.</div>",
      ),
    ).toBe("In [A](https://a.b/).");
  });

  it("says where the page shows a piece at work, in place of its words", () => {
    expect(
      below(
        '<section aria-labelledby="a"><h2>Try it</h2><p>Here it is:</p><div><p>Before</p><div data-slot="card"><span data-slot="badge">New</span></div></div><p>Go on.</p></section>',
      ),
    ).toBe("## Try it\n\nHere it is:\n\n(The page shows it here.)\n\nGo on.");
  });

  it("writes a term and what is said of it on one line", () => {
    expect(
      below(
        "<dl><div><dt>The page</dt><dd><code>--background</code></dd><dd><code>--foreground</code></dd></div></dl>",
      ),
    ).toBe("- The page: `--background`, `--foreground`");
  });

  it("stops when the page has no text", () => {
    expect(() => pageMarkdown("<main><h1>Vite</h1></main>", "/docs/vite/", twins)).toThrow(
      "no text",
    );
  });
});
