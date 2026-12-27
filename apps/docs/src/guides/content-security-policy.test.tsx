import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readSnippet } from "../content/recipes";
import { repoRoot } from "../content/repo";
import { dataPictures, frames, pageData, styleElements } from "../content/what-pieces-do";
import { proxy } from "../snippets/csp-proxy";

const nonceOf = (policy: string | null) => /'nonce-([^']+)'/.exec(policy ?? "")?.[1];

describe("The proxy", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sends one nonce to the browser and to Next.js, a new one each time", () => {
    const seen = [1, 2].map(() => {
      const { headers } = proxy(new NextRequest("https://example.com/"));
      const nonce = nonceOf(headers.get("Content-Security-Policy"));
      expect(nonce).toBeTruthy();
      expect(nonceOf(headers.get("x-middleware-request-content-security-policy"))).toBe(nonce);
      expect(headers.get("x-middleware-request-x-nonce")).toBe(nonce);
      return nonce;
    });
    expect(seen[0]).not.toBe(seen[1]);
  });

  it("lets eval through in development alone, where React asks for it", () => {
    const scripts = () => {
      const { headers } = proxy(new NextRequest("https://example.com/"));
      return /script-src ([^;]*)/.exec(headers.get("Content-Security-Policy") ?? "")?.[1];
    };
    vi.stubEnv("NODE_ENV", "production");
    expect(scripts()).toMatch(/^'self' 'nonce-[^']+' 'strict-dynamic'$/);
    vi.stubEnv("NODE_ENV", "development");
    expect(scripts()).toMatch(/^'self' 'nonce-[^']+' 'strict-dynamic' 'unsafe-eval'$/);
  });

  it("writes no nonce beside 'unsafe-inline', which would switch it off", () => {
    const style = readSnippet("csp-proxy.ts").match(/"style-src[^"]*"/)?.[0];
    expect(style).toBe(`"style-src 'self' 'unsafe-inline'"`);
  });
});

describe("What the guide names", () => {
  const src = join(repoRoot(), "packages", "ui", "src");
  const sources = readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter((path) => /\.tsx?$/.test(path) && !/\.test\./.test(path))
    .map((path) => readFileSync(join(src, path), "utf8"));

  it("has the pieces with a style element, and their pictures in CSS", () => {
    expect(styleElements()).toContain("progress");
    expect(styleElements()).not.toContain("button");
    expect(styleElements()).not.toContain("aurora");
    expect(Array.isArray(dataPictures())).toBe(true);
  });

  // An update of Base UI, or a new component on it, may add a second one.
  it("is right that Slider alone has a script", () => {
    const base = dirname(createRequire(import.meta.url).resolve("@base-ui/react/package.json"));
    const users = readdirSync(base, { recursive: true, encoding: "utf8" })
      .map((path) => path.replaceAll("\\", "/"))
      .filter((path) => path.endsWith(".js"))
      .filter((path) => !path.startsWith("esm/") && !path.includes("internals/"))
      .filter((path) => readFileSync(join(base, path), "utf8").includes("PrehydrationScript"));
    expect(users.sort()).toEqual([
      "slider/thumb/SliderThumb.js",
      "tabs/indicator/TabsIndicator.js",
    ]);
    expect(sources.filter((text) => /\bBaseSlider\.Thumb\b/.test(text))).toHaveLength(1);
    expect(sources.filter((text) => /Tabs\.Indicator\b/.test(text))).toEqual([]);
  });

  const code = sources.map((text) => text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ""));

  it("has every script element, and every frame", () => {
    // Slider's comes from Base UI, above. The others hold data: Breadcrumbs Menu's and StructuredData's.
    const all = code.flatMap((text) => text.match(/<script\b[^>]*/gi) ?? []);
    // Those without a nonce are in the page that Sandbox Preview writes for its frame. The guide says what
    // your policy does to them.
    expect(all.filter((script) => script === "<script")).toHaveLength(2);
    expect(frames()).toContain("sandbox-preview");
    const scripts = all.filter((script) => script !== "<script");
    expect(scripts.filter((script) => !script.includes("application/ld+json"))).toEqual([
      expect.stringContaining("nonce={nonce}"),
    ]);
    expect(scripts).toHaveLength(3);
    expect(pageData()).toEqual(["breadcrumbs-menu"]);
    // Sandbox Preview has two files with one, as its frame holds another.
    expect(code.filter((text) => /<iframe\b/.test(text))).toHaveLength(frames().length + 1);
  });

  it("is right that nothing needs eval, or a site that the app hasn't named", () => {
    expect(code.filter((text) => /\bnew Function\(|(?<![\w.])eval\(/.test(text))).toEqual([]);
    expect(code.filter((text) => /<(?:script|iframe)\b[^>]*src="/.test(text))).toEqual([]);
  });
});
