import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { missingCode, siteProblems, siteSettings } from "./deployed.ts";

describe("siteSettings", () => {
  it("builds the plain site for this machine when nothing is set", () => {
    expect(siteSettings({})).toEqual({ basePath: "", registryBaseUrl: "http://localhost:4320" });
  });

  it("takes a base path with the address that ends in it", () => {
    const registryBaseUrl = "https://example.com/glowyx-ui";
    expect(
      siteSettings({ DOCS_BASE_PATH: "/glowyx-ui", REGISTRY_BASE_URL: registryBaseUrl }),
    ).toEqual({ basePath: "/glowyx-ui", registryBaseUrl });
  });

  it("takes an address of its own, without a base path", () => {
    const registryBaseUrl = "https://example.com";
    expect(siteSettings({ REGISTRY_BASE_URL: registryBaseUrl })).toEqual({
      basePath: "",
      registryBaseUrl,
    });
  });

  it.each([undefined, ""])("refuses a base path when the registry address is %j", (address) => {
    const env = { DOCS_BASE_PATH: "/glowyx-ui", REGISTRY_BASE_URL: address };
    expect(() => siteSettings(env)).toThrow("REGISTRY_BASE_URL");
  });

  it.each([undefined, "/other"])(
    "refuses an address under /glowyx-ui for the base path %j",
    (path) => {
      const env = { DOCS_BASE_PATH: path, REGISTRY_BASE_URL: "https://example.com/glowyx-ui" };
      expect(() => siteSettings(env)).toThrow("DOCS_BASE_PATH");
    },
  );
});

describe("siteProblems", () => {
  const underPath = { basePath: "/glowyx-ui", registryBaseUrl: "https://example.com/glowyx-ui" };
  let out: string;

  beforeEach(async () => {
    out = await mkdtemp(join(tmpdir(), "glowyx-site-"));
    await put(
      "index.html",
      '<a href="/glowyx-ui/docs/">Docs</a><a href="#top">Top</a><a href="https://example.com/">Out</a>' +
        '<a href="//example.com/">Out</a><script src="/glowyx-ui/_next/a.js"></script>',
    );
    await put(
      "r/button.json",
      '{"registryDependencies":["https://example.com/glowyx-ui/r/a.json"]}',
    );
  });
  afterEach(() => rm(out, { recursive: true, force: true }));

  async function put(path: string, body: string): Promise<void> {
    await mkdir(join(out, path, ".."), { recursive: true });
    await writeFile(join(out, path), body);
  }

  it("finds nothing wrong with a site that keeps to its base path", async () => {
    expect(await siteProblems(out, underPath)).toEqual([]);
  });

  it("finds a link and a file outside the base path, on any page", async () => {
    await put(
      "docs/a/index.html",
      '<a class="b" href="/blocks/">B</a><img src="/glowyx-ui-2/b.png">',
    );
    expect(await siteProblems(out, underPath)).toEqual([
      "docs/a/index.html points to /blocks/, outside /glowyx-ui",
      "docs/a/index.html points to /glowyx-ui-2/b.png, outside /glowyx-ui",
    ]);
  });

  it("leaves alone what reads like a link in the code of a file", async () => {
    await put("code/examples/link.tsx.html", '<pre>const html = `<a href="/pricing">`</pre>');
    expect(await siteProblems(out, underPath)).toEqual([]);
  });

  it.each(["", "/glowyx-ui"])("finds code that a page shows and nobody wrote, %j", async (base) => {
    await put("code/examples/a.tsx.html", "<pre></pre>");
    const link = (name: string) => `<a class="b" href="${base}/code/examples/${name}.tsx.html">`;
    await put("docs/a/index.html", link("a") + link("b") + link("b"));
    expect(await missingCode(out, base)).toEqual([
      "docs/a/index.html shows code/examples/b.tsx.html, which isn't there",
    ]);
  });

  it("passes by code that shows a link, and the links of a running example", async () => {
    await put(
      "docs/b/index.html",
      '<pre>&lt;a <i>href="/team"</i>&gt; src="/sea.mp3"</pre>' +
        '<div data-example="" class="a"><div><a href="/team">Team</a></div><a href="/team">T</a></div>' +
        '<a href="/after/">After</a>',
    );
    expect(await siteProblems(out, underPath)).toEqual([
      "docs/b/index.html points to /after/, outside /glowyx-ui",
    ]);
  });

  it("finds a registry item that points to this machine", async () => {
    await put("r/card.json", '{"registryDependencies":["http://localhost:4320/r/a.json"]}');
    expect(await siteProblems(out, underPath)).toEqual(["r/card.json points to localhost"]);
  });

  it("finds it on a site with an address of its own too", async () => {
    await put("r/card.json", '{"registryDependencies":["http://localhost:4320/r/a.json"]}');
    const ownAddress = siteSettings({ REGISTRY_BASE_URL: "https://example.com" });
    expect(await siteProblems(out, ownAddress)).toEqual(["r/card.json points to localhost"]);
  });

  it("lets the plain site point anywhere on this machine", async () => {
    await put("r/card.json", '{"registryDependencies":["http://localhost:4320/r/a.json"]}');
    expect(await siteProblems(out, siteSettings({}))).toEqual([]);
  });
});
