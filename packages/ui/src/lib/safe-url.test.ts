import { describe, expect, it } from "vitest";
import { safeUrl, sourceHost } from "./safe-url.js";

describe("safeUrl", () => {
  it("gives an ordinary address back as the browser reads it", () => {
    expect(safeUrl(" https://Docs.Example.com:443/a b?c=1#d ")).toEqual({
      href: "https://docs.example.com/a%20b?c=1#d",
      host: "docs.example.com",
      external: true,
      lookalike: false,
    });
    expect(safeUrl("http://localhost:3000")?.host).toBe("localhost:3000");
    // On an https page a browser would read this one as a place inside it.
    expect(safeUrl("https:evil.example")?.href).toBe("https://evil.example/");
  });

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "java\tscript:alert(1)",
    "java\r\nscript:alert(1)",
    "\u0001\u0000 javascript:alert(1)",
    "java\u0000script:alert(1)",
    "\u001fjavascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "blob:https://example.com/1",
    "file:///etc/passwd",
    "intent://scan/#Intent;end",
  ])("leaves %j as text", (address) => {
    expect(safeUrl(address)).toBeNull();
  });

  it("never lets a script through, even when asked to", () => {
    const schemes = ["javascript", "javascript:", "vbscript", "data"];
    expect(safeUrl("javascript:alert(1)", { schemes })).toBeNull();
    expect(safeUrl("vbscript:msgbox(1)", { schemes })).toBeNull();
    expect(safeUrl("data:image/png;base64,AA==", { schemes })?.host).toBe("");
  });

  it.each(["//evil.example/a", "/\\evil.example/a", "\\\\evil.example/a", "/\t/evil.example/a"])(
    "takes %j for another site, and writes it out",
    (address) => {
      expect(safeUrl(address)).toMatchObject({
        href: "https://evil.example/a",
        host: "evil.example",
        external: true,
      });
      expect(safeUrl(address, { schemes: ["http"] })?.href).toBe("http://evil.example/a");
      expect(safeUrl(address, { schemes: ["mailto"] })).toBeNull();
      expect(safeUrl(address, { allow: ["https://example.com"] })).toBeNull();
    },
  );

  it("refuses a name before the @, which only looks like the site", () => {
    expect(safeUrl("https://bank.example@evil.example")).toBeNull();
    expect(safeUrl("https://bank.example:pw@evil.example/")).toBeNull();
    expect(safeUrl("//bank.example@evil.example")).toBeNull();
    // An @ after the host is a path, as on many sites with profiles.
    expect(safeUrl("https://social.example/@ada")?.host).toBe("social.example");
  });

  it("takes mail addresses, and other schemes when asked", () => {
    expect(safeUrl("mailto:ada@example.com")).toEqual({
      href: "mailto:ada@example.com",
      host: "",
      external: false,
      lookalike: false,
    });
    expect(safeUrl("tel:+441632960000")).toBeNull();
    expect(safeUrl("tel:+441632960000", { schemes: ["TEL:"] })?.href).toBe("tel:+441632960000");
    expect(safeUrl("http://example.com", { schemes: ["https"] })).toBeNull();
  });

  it("flags a name that may pass for another, and keeps the form that tells", () => {
    expect(safeUrl("https://\u0430pple.com/")).toMatchObject({
      host: "xn--pple-43d.com",
      lookalike: true,
    });
    expect(safeUrl("https://shop.xn--pple-43d.com/")?.lookalike).toBe(true);
    expect(safeUrl("https://example.com/xn--a")?.lookalike).toBe(false);
  });

  it("keeps an address inside the site as it is, without knowing the site", () => {
    for (const href of ["/help", "help/a:b", "../a", "#prices", "?page=2", "/.//evil.example"]) {
      expect(safeUrl(href)).toEqual({ href, host: "", external: false, lookalike: false });
      expect(safeUrl(href, { relative: false })).toBeNull();
      expect(safeUrl(href, { allow: [] })?.href).toBe(href);
    }
  });

  it("lets only the places on the list pass", () => {
    const allow = ["https://images.example.com/", "http://localhost:3000"];
    expect(safeUrl("https://images.example.com/a.png", { allow })).not.toBeNull();
    expect(safeUrl("http://localhost:3000/a.png", { allow })).not.toBeNull();
    for (const elsewhere of [
      "https://evil.example/?q=secret",
      "http://images.example.com/a.png",
      "https://images.example.com:8443/a.png",
      "https://images.example.com.evil.example/a.png",
      "mailto:ada@example.com",
    ]) {
      expect(safeUrl(elsewhere, { allow }), elsewhere).toBeNull();
    }
  });

  it("lets nobody in for an entry that is no origin", () => {
    const allow = ["images.example.com", "https://images.example.com/team/", "data:", "*", ""];
    expect(safeUrl("https://images.example.com/a.png", { allow })).toBeNull();
    expect(safeUrl("data:,a", { allow, schemes: ["data"] })).toBeNull();
  });

  it("asks a function about each address with a scheme", () => {
    const allow = (url: URL) => url.hostname.endsWith(".example.com");
    expect(safeUrl("https://a.example.com/1", { allow })?.host).toBe("a.example.com");
    expect(safeUrl("https://evil.example/1", { allow })).toBeNull();
  });

  it("gives null for what can't be read", () => {
    for (const broken of ["", "  \n", null, undefined, "https://", "http://[", "https://a b/"]) {
      expect(safeUrl(broken)).toBeNull();
    }
    expect(safeUrl(7 as unknown as string)).toBeNull();
  });

  it("throws for none of 1,000 random strings, and gives no script back", () => {
    const parts = ["java", "script", ":", "/", "\\", "@", "#", "%", "[", "]", "\t", "\0", "\ud800"];
    parts.push("http", "s", "xn--", ".", "a", " ", "?", "é", "data", "&", "\u202e", "1");
    let seed = 7;
    const random = (below: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % below;
    };
    for (let i = 0; i < 1000; i++) {
      const text = Array.from({ length: random(12) }, () => parts[random(parts.length)]).join("");
      const { href = "" } = safeUrl(text) ?? {};
      expect(new URL(href, "https://own.example").protocol).toMatch(/^(https?|mailto):$/);
      expect(typeof sourceHost(text)).toBe("string");
    }
  });
});

describe("sourceHost", () => {
  it.each([
    ["https://www.example.com/a?b", "example.com"],
    ["https://docs.example.com", "docs.example.com"],
    ["http://WWW.example.com:80", "example.com"],
    ["https://www.example.com:8443/", "example.com:8443"],
    ["//www.example.com/a", "example.com"],
    ["https://www.com/", "www.com"],
    ["https://www.com:8080/", "www.com:8080"],
    ["/help", ""],
    ["mailto:ada@example.com", ""],
    ["https://bank.example@evil.example", ""],
    ["", ""],
    [undefined, ""],
  ])("%j is %j", (href, host) => {
    expect(sourceHost(href)).toBe(host);
  });
});
