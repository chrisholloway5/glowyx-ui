import { describe, expect, it } from "vitest";
import {
  type SandboxRight,
  sandboxNews,
  sandboxPage,
  sandboxPolicy,
  sandboxTokens,
} from "./sandbox-page.js";

/** The two documents, as a browser reads them. */
function read(srcdoc: string) {
  const parser = new DOMParser();
  const outer = parser.parseFromString(srcdoc, "text/html");
  const frame = outer.querySelector("iframe") as HTMLIFrameElement;
  const source = frame.getAttribute("srcdoc") ?? "";
  return { outer, frame, source, page: parser.parseFromString(source, "text/html") };
}
const directive = (policy: string, name: string) =>
  policy.split("; ").find((each) => each.startsWith(`${name} `));

describe("sandboxTokens", () => {
  it("allows scripts and forms, unless it is told otherwise", () => {
    expect(sandboxTokens()).toBe("allow-scripts allow-forms");
    expect(sandboxTokens([])).toBe("");
    expect(sandboxTokens(["scripts", "forms", "forms"])).toBe("allow-scripts allow-forms");
  });

  it("never gives a page the rights of yours", () => {
    const asked = ["scripts", "same-origin", "allow-same-origin", "top-navigation", "toString"];
    expect(sandboxTokens(asked as SandboxRight[])).toBe("allow-scripts");
  });
});

describe("sandboxPolicy", () => {
  it("closes the network", () => {
    const policy = sandboxPolicy();
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("frame-src 'none'");
    expect(directive(policy, "connect-src")).toBe("connect-src blob: data:");
    expect(policy).not.toMatch(/https?:|\*/);
  });

  it("opens it for origins, and for nothing that isn't one", () => {
    const policy = sandboxPolicy({
      network: [
        "https://api.example.com/v1?a=b",
        "wss://live.example.com",
        "*",
        "https:",
        "'self'; script-src *",
        "javascript:alert(1)",
        "file:///etc",
        // Addresses all the same, with a host that would end the directive or the policy.
        "https://a.example;frame-src",
        "https://a.example,b.example",
      ],
    });
    expect(directive(policy, "connect-src")).toBe(
      "connect-src blob: data: https://api.example.com wss://live.example.com",
    );
    expect(policy).not.toContain("*");
  });

  it("lets a form go to the same origins, unless forms aren't allowed", () => {
    const network = ["https://api.example.com"];
    expect(directive(sandboxPolicy({ allow: ["scripts"], network }), "form-action")).toBe(
      "form-action 'none'",
    );
    expect(directive(sandboxPolicy({ network }), "form-action")).toBe(
      "form-action https://api.example.com",
    );
    expect(directive(sandboxPolicy({ allow: ["forms"] }), "form-action")).toBe(
      "form-action 'none'",
    );
  });
});

describe("sandboxPage", () => {
  it("puts the page into a frame of its own, under a policy", () => {
    const html = '<!doctype html>\n<html lang="pt"><body title="a &quot; b">Olá & "bom dia"</body>';
    const { outer, frame, page } = read(sandboxPage(html));
    expect(outer.querySelector("meta[http-equiv]")?.getAttribute("content")).toBe(sandboxPolicy());
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts allow-forms");
    expect(page.documentElement.lang).toBe("pt");
    expect(page.body.title).toBe('a " b');
    expect(page.body.textContent).toContain('Olá & "bom dia"');
  });

  it("can't be left by what a page has in it", () => {
    const html = `</iframe></script>"><img id="out" src=x onerror=alert(1)>&quot;&gt;`;
    const { outer, page } = read(sandboxPage(html));
    expect(outer.querySelector("#out")).toBeNull();
    expect(outer.querySelectorAll("iframe")).toHaveLength(1);
    expect(page.querySelector("#out")).not.toBeNull();
  });

  it.each([
    ["<!doctype html>\n<p>a", "<!doctype html><script>"],
    [
      "\n <!-- a --><!-- b -->\n<!DOCTYPE html><p>a",
      "\n <!-- a --><!-- b -->\n<!DOCTYPE html><script>",
    ],
    ["<p>a", "<script>"],
    ["<!-- never ends", "<script>"],
    ["<!doctype", "<script>"],
    ["", "<script>"],
  ])("puts its script first, and keeps the lines: %j", (html, start) => {
    const { source } = read(sandboxPage(html));
    expect(source.startsWith(start)).toBe(true);
    expect(source.split("\n")).toHaveLength(html.split("\n").length);
    expect(source.replace(/<script>[\s\S]*<\/script>/, "")).toBe(html);
  });

  it("reads a page of comments without a doctype at once", () => {
    const started = performance.now();
    sandboxPage("<!---->".repeat(20_000));
    expect(performance.now() - started).toBeLessThan(2000);
  });

  it("puts no script into a page that may have none", () => {
    const { frame, source } = read(sandboxPage("<p>a", { allow: [] }));
    expect(source).toBe("<p>a");
    expect(frame.getAttribute("sandbox")).toBe("");
  });

  it("has scripts that a browser can read", () => {
    const { outer, page } = read(sandboxPage("<p>a", { allow: ["scripts", "popups"] }));
    for (const script of [outer.querySelector("script"), page.querySelector("script")]) {
      expect(() => new Function(script?.textContent ?? "")).not.toThrow();
      expect(script?.textContent?.length).toBeGreaterThan(100);
    }
  });
});

describe("sandboxNews", () => {
  it("reads what the frame says", () => {
    expect(sandboxNews({ "glowyx-sandbox": "ready" })).toEqual({ kind: "ready" });
    expect(sandboxNews({ "glowyx-sandbox": "left" })).toEqual({ kind: "left" });
    expect(sandboxNews({ "glowyx-sandbox": "message", data: { a: 1 } })).toEqual({
      kind: "message",
      data: { a: 1 },
    });
  });

  it("takes only lines as they should be", () => {
    const lines = [
      { level: "error", text: "a is not defined", line: 3, column: 7 },
      { level: "log", text: "b", line: "3" },
      { level: "fatal", text: "c" },
      { level: "log", text: { toString: () => "d" } },
      null,
      { level: "log", text: "e".repeat(5000) },
    ];
    const news = sandboxNews({ "glowyx-sandbox": "lines", lines });
    expect(news?.kind === "lines" && news.lines.slice(0, 2)).toEqual([
      { level: "error", text: "a is not defined", line: 3, column: 7 },
      { level: "log", text: "b" },
    ]);
    expect(news?.kind === "lines" && news.lines[2]?.text).toHaveLength(2001);
  });

  it("reads no more of a flood than it keeps", () => {
    const lines = Array.from({ length: 5000 }, (_, i) => ({ level: "error", text: `${i}` }));
    const news = sandboxNews({ "glowyx-sandbox": "lines", lines });
    expect(news?.kind === "lines" && news.lines).toHaveLength(200);
    expect(news?.kind === "lines" && news.lines.at(-1)?.text).toBe("4999");
  });

  it("knows nothing of the rest", () => {
    for (const data of [null, undefined, "ready", 1, {}, { "glowyx-sandbox": "begin" }, []]) {
      expect(sandboxNews(data)).toBeUndefined();
    }
  });
});
