import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { withoutData } from "./data-once.ts";
import { siteProblems, siteSettings } from "./deployed.ts";

const site = "https://example.com/glowyx-ui";

describe("siteSettings", () => {
  it("builds the plain site for this machine when nothing is set", () => {
    expect(siteSettings({}, site)).toEqual({
      basePath: "",
      registryBaseUrl: "http://localhost:4320",
      local: true,
    });
  });

  it("takes a base path with the address that ends in it", () => {
    expect(siteSettings({ DOCS_BASE_PATH: "/glowyx-ui", REGISTRY_BASE_URL: site }, site)).toEqual({
      basePath: "/glowyx-ui",
      registryBaseUrl: site,
      local: false,
    });
  });

  it("takes an address of its own, without a base path", () => {
    const own = "https://example.org";
    expect(siteSettings({ REGISTRY_BASE_URL: own }, own)).toEqual({
      basePath: "",
      registryBaseUrl: own,
      local: false,
    });
  });

  it("refuses an address that isn't the one in the pages' own links", () => {
    const env = {
      DOCS_BASE_PATH: "/glowyx-ui",
      REGISTRY_BASE_URL: "https://example.org/glowyx-ui",
    };
    expect(() => siteSettings(env, site)).toThrow(
      "REGISTRY_BASE_URL is https://example.org/glowyx-ui, but SITE_URL in src/content/site.ts is https://example.com/glowyx-ui",
    );
  });

  it.each([undefined, ""])("refuses a base path when the registry address is %j", (address) => {
    const env = { DOCS_BASE_PATH: "/glowyx-ui", REGISTRY_BASE_URL: address };
    expect(() => siteSettings(env, site)).toThrow("REGISTRY_BASE_URL");
  });

  it.each([undefined, "/other"])(
    "refuses an address under /glowyx-ui for the base path %j",
    (path) => {
      const env = { DOCS_BASE_PATH: path, REGISTRY_BASE_URL: site };
      expect(() => siteSettings(env, site)).toThrow("DOCS_BASE_PATH");
    },
  );
});

describe("siteProblems", () => {
  let out: string;
  const deployed = { basePath: "/glowyx-ui", local: false };
  const problems = (madeUp?: Parameters<typeof siteProblems>[2]) =>
    siteProblems(out, deployed, madeUp);

  beforeEach(async () => {
    out = await mkdtemp(join(tmpdir(), "glowyx-site-"));
    await put(
      "index.html",
      '<title>Home</title><a href="/glowyx-ui/docs/">Docs</a><a href="#top">Top</a>' +
        '<a href="https://example.com/">Out</a><a href="//example.com/">Out</a>' +
        '<script src="/glowyx-ui/_next/a.js?v=1"></script>',
    );
    await put("docs/index.html", '<title>Docs</title><h2 id="how it works">How it works</h2>');
    await put("_next/a.js", "");
    await put("r/button.json", `{"registryDependencies":["${site}/r/a.json"]}`);
  });
  afterEach(() => rm(out, { recursive: true, force: true }));

  async function put(path: string, body: string): Promise<void> {
    await mkdir(join(out, path, ".."), { recursive: true });
    await writeFile(join(out, path), body);
  }

  it("finds nothing wrong with a site that keeps to its base path", async () => {
    expect(await problems()).toEqual([]);
  });

  it("finds a link and a file outside the base path, on any page", async () => {
    await put(
      "docs/a/index.html",
      '<title>A</title><a class="b" href="/blocks/">B</a><img src="/glowyx-ui-2/b.png">',
    );
    expect(await problems()).toEqual([
      "docs/a/index.html points to /blocks/, outside /glowyx-ui",
      "docs/a/index.html points to /glowyx-ui-2/b.png, outside /glowyx-ui",
    ]);
  });

  it("finds what isn't there, once for all pages that point to it", async () => {
    const gone = '<a href="/glowyx-ui/docs/gone/">Gone</a>';
    await put("docs/a/index.html", `<title>A</title>${gone}<img src="/glowyx-ui/b.png">`);
    await put("docs/b/index.html", `<title>B</title>${gone}`);
    expect(await problems()).toEqual([
      "docs/a/index.html and 1 more point to /glowyx-ui/docs/gone/, which isn't there",
      "docs/a/index.html points to /glowyx-ui/b.png, which isn't there",
    ]);
  });

  it("finds a part that a page doesn't have, on itself or on another", async () => {
    await put(
      "docs/a/index.html",
      '<title>A</title><p id="here"></p><a href="#here">1</a><a href="#there">2</a>' +
        '<a href="/glowyx-ui/docs/?a=1&amp;b=2#how%20it%20works">3</a><a href="/glowyx-ui/docs/#why">4</a>',
    );
    expect(await problems()).toEqual([
      "docs/a/index.html points to #there, but that page has no such part",
      "docs/a/index.html points to /glowyx-ui/docs/#why, but that page has no such part",
    ]);
  });

  it("finds code that a page fetches and nobody wrote", async () => {
    await put("code/ours/a.json", '{"a-basic.tsx":["f1","a"]}');
    const box = (name: string) =>
      `{\\"file\\":\\"/code/ours/${name.slice(0, 1)}.json#${name}.tsx\\"}`;
    await put(
      "docs/a/index.html",
      `<title>A</title><script>self.push("${box("a-basic")}${box("b-basic")}")</script>`,
    );
    expect(await problems()).toEqual([
      "docs/a/index.html points to /code/ours/b.json#b-basic.tsx, which isn't there",
    ]);
  });

  it("finds a file that the colours of its item don't have", async () => {
    await put("code/copied/a.json", '{"components/ui/a.tsx":"f1"}');
    const box = (name: string) => `{\\"file\\":\\"/code/copied/a.json#${name}\\"}`;
    await put(
      "docs/a/index.html",
      `<title>A</title><script>self.push("${box("components/ui/a.tsx")}${box("lib/b.ts")}")</script>`,
    );
    expect(await problems()).toEqual([
      "docs/a/index.html points to /code/copied/a.json#lib/b.ts, which isn't there",
    ]);
  });

  it("finds code that nobody wrote also where a page fetches its data", async () => {
    const data = '{"file":"/code/ours/b.json#b-basic.tsx"}';
    await put("docs/a/index.html", withoutData("<head><title>A</title></head>", data));
    await put("docs/a/index.txt", data);
    expect(await problems()).toEqual([
      "docs/a/index.html points to /code/ours/b.json#b-basic.tsx, which isn't there",
    ]);
  });

  it("finds two pages with one title, and one without", async () => {
    await put("docs/a/index.html", "<title>Docs</title>");
    await put("docs/b/index.html", "<p>B</p>");
    // These have the title of the page they stand for.
    await put("404.html", "<title>Docs</title>");
    await put("docs/c/index.html", '<title>Docs</title><meta http-equiv="refresh" content="0">');
    expect(await problems()).toEqual([
      "docs/b/index.html has no title",
      "docs/index.html has the title of docs/a/index.html: Docs",
    ]);
  });

  it("tells titles apart that only look alike before a browser reads them", async () => {
    await put("docs/a/index.html", "<title>What&#x27;s new</title>");
    await put("docs/b/index.html", "<title>What&amp;#x27;s new</title>");
    expect(await problems()).toEqual([]);
  });

  it("passes over what is in a script, however its end is written", async () => {
    await put(
      "docs/a/index.html",
      `<title>A</title><script>self.push('<a href="/gone/">')</script ><a href="/other/">B</a>`,
    );
    expect(await problems()).toEqual(["docs/a/index.html points to /other/, outside /glowyx-ui"]);
  });

  it("finds a file that a page loads from another host, and lets it link there", async () => {
    await put(
      "docs/a/index.html",
      `<title>A</title><link rel="canonical" href="${site}/docs/a/">` +
        '<link rel="stylesheet" href="https://fonts.example/a.css"><img src="//cdn.example/a.png">',
    );
    expect(await problems()).toEqual([
      "docs/a/index.html loads https://fonts.example/a.css from another host",
      "docs/a/index.html loads //cdn.example/a.png from another host",
    ]);
  });

  it("passes over code on show, and the addresses that a page's examples may hold", async () => {
    await put(
      "docs/a/index.html",
      '<title>A</title><pre>&lt;audio src="/sea.mp3"></pre><a href="/orders">Orders</a>',
    );
    await put("docs/b/index.html", '<title>B</title><a href="/orders">Orders</a>');
    const madeUp = (page: string) => (page === "docs/a/index.html" ? [/^\/orders$/] : []);
    expect(await problems(madeUp)).toEqual([
      "docs/b/index.html points to /orders, outside /glowyx-ui",
    ]);
  });

  it("finds a registry item that points to this machine, but not in a build for it", async () => {
    await put("index.html", "<title>Home</title>");
    await put("r/card.json", '{"registryDependencies":["http://localhost:4320/r/a.json"]}');
    expect(await problems()).toEqual(["r/card.json points to localhost"]);
    expect(await siteProblems(out, { basePath: "", local: false })).toEqual([
      "r/card.json points to localhost",
    ]);
    expect(await siteProblems(out, { basePath: "", local: true })).toEqual([]);
  });

  it("lets the code of a registry item speak of it", async () => {
    await put("index.html", "<title>Home</title>");
    await put("r/card.json", '{"files":[{"content":"// Not \\"localhost:3000\\"."}]}');
    expect(await problems()).toEqual([]);
  });
});
