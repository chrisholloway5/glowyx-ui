import { describe, expect, it } from "vitest";
import { shortAddress } from "./link-preview-address.js";

describe("shortAddress", () => {
  it.each([
    ["https://www.harbour.example/tides/?utm_source=mail#march", "harbour.example/tides"],
    ["https://harbour.example", "harbour.example"],
    ["http://harbour.example:8080/a/b.html", "harbour.example:8080/a/b.html"],
    ["//harbour.example/tides", "harbour.example/tides"],
    [
      "https://harbour.example/caf%C3%A9/%D9%85%D9%8A%D9%86%D8%A7%D8%A1",
      "harbour.example/café/ميناء",
    ],
    ["/orders/1042?from=mail", "/orders/1042"],
    ["mailto:tides@harbour.example?subject=March", "tides@harbour.example"],
  ])("%s is %s", (href, short) => {
    expect(shortAddress(href)).toBe(short);
  });

  it("shows the real name of a site that looks like another", () => {
    expect(shortAddress("https://h\u0430rbour.example/tides")).toBe("xn--hrbour-3nf.example/tides");
  });

  it("writes out no letter that can't be seen or that turns the others round", () => {
    expect(shortAddress("https://harbour.example/a%E2%80%AEgpj")).toBe(
      "harbour.example/a%E2%80%AEgpj",
    );
    expect(shortAddress("https://harbour.example/a%20b")).toBe("harbour.example/a%20b");
    expect(shortAddress("https://harbour.example/%E0%A4%A")).toBe("harbour.example/%E0%A4%A");
  });

  it.each(["javascript:alert(1)", "https://bank.example@harbour.example/", "?page=2", "#march"])(
    "gives %s back as it is",
    (href) => {
      expect(shortAddress(href)).toBe(href);
    },
  );

  it("reads a stranger's long row of slashes at once", () => {
    const path = `${"/".repeat(100_000)}a`;
    const began = performance.now();
    expect(shortAddress(`https://harbour.example${path}//`)).toBe(`harbour.example${path}`);
    expect(performance.now() - began).toBeLessThan(1000);
  });

  it("has nothing to say about no address", () => {
    expect(shortAddress(undefined)).toBe("");
    expect(shortAddress("  ")).toBe("");
  });
});
