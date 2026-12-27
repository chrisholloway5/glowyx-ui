import { describe, expect, it } from "vitest";
import { safeReturnPath, withReturnPath } from "./safe-return-path.js";

describe("safeReturnPath", () => {
  it.each([
    "/orders",
    "/orders?page=2&sort=-date#row-7",
    "/files/a%2Fb",
    "/go?to=https%3A%2F%2Fexample.com",
    "/search/100%",
    "/caf%C3%A9",
    "/settings/login",
    "/docs/register",
    "/signing",
    "/",
  ])("gives back %s", (path) => {
    expect(safeReturnPath(path, { fallback: "/no" })).toBe(path);
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "///evil.example",
    "/\\evil.example",
    "\\\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    " //evil.example",
    "/.//evil.example",
    "/a/..//evil.example",
    "/%2Fevil.example",
    "/%2f%2fevil.example",
    "/%5Cevil.example",
    "/%252Fevil.example",
    "/%25252525252525252Fevil.example",
    "/%09/evil.example",
    "/%2e%2f/evil.example",
    "javascript:alert(1)",
    "java\tscript:alert(1)",
    "data:text/html,x",
    "evil.example",
    "http://[",
    "//[",
    `/${"a".repeat(2000)}`,
    "",
  ])("refuses %j", (path) => {
    expect(safeReturnPath(path)).toBe("/");
    expect(safeReturnPath(path, { fallback: "/home" })).toBe("/home");
  });

  it("takes nothing for nothing, and a parameter that is there twice", () => {
    for (const input of [null, undefined, ["/a", "/b"], 7 as unknown as string]) {
      expect(safeReturnPath(input, { fallback: "/home" })).toBe("/home");
    }
  });

  it.each([
    "/sign-in",
    "/sign-in?next=/orders",
    "/Login/",
    "/log_out",
    "/signup",
    "/register",
    "/en/sign-in",
    "/pt-br/account/logout",
    "/auth/sign-in/verify",
    "/api/auth/logout",
    "/sign%2Din",
    "/a/../sign-out",
  ])("doesn't go round in circles: %s", (path) => {
    expect(safeReturnPath(path, { fallback: "/home" })).toBe("/home");
  });

  it("asks allow too, and only about a path that is good", () => {
    const seen: string[] = [];
    const allow = (url: URL) => {
      seen.push(url.pathname);
      return !url.pathname.startsWith("/admin");
    };
    expect(safeReturnPath("/admin/users", { allow })).toBe("/");
    expect(safeReturnPath("/orders", { allow })).toBe("/orders");
    expect(safeReturnPath("//evil.example", { allow })).toBe("/");
    expect(seen).toEqual(["/admin/users", "/orders"]);
  });

  it("gives an answer that is good the second time too", () => {
    const once = safeReturnPath("/a/./b\\c d?q=ü#é");
    expect(once).toBe("/a/b/c%20d?q=%C3%BC#%C3%A9");
    expect(safeReturnPath(once)).toBe(once);
  });
});

describe("withReturnPath", () => {
  it("adds the page as next, whatever the link holds already", () => {
    expect(withReturnPath("/sign-in", "/orders?page=2")).toBe("/sign-in?next=%2Forders%3Fpage%3D2");
    expect(withReturnPath("/sign-in?plan=team&next=%2Fold#form", "/orders")).toBe(
      "/sign-in?plan=team&next=%2Forders#form",
    );
    expect(withReturnPath("https://id.example.com/login", "/orders")).toBe(
      "https://id.example.com/login?next=%2Forders",
    );
  });

  it("comes back out of the address as it went in", () => {
    const from = "/orders?q=a%26b&page=2#row";
    const href = withReturnPath("/sign-in", from);
    const next = new URL(href, "https://app.example").searchParams.get("next");
    expect(safeReturnPath(next)).toBe(from);
  });

  it("carries the page along from signing in to signing up", () => {
    expect(withReturnPath("/sign-up", "/sign-in?next=%2Forders")).toBe("/sign-up?next=%2Forders");
    expect(withReturnPath("/sign-up", "/sign-in?next=//evil.example")).toBe("/sign-up");
  });

  it("adds nothing to a link that leads to that page itself, as a server gives it at the end", () => {
    const from = "/orders?page=2#row-7";
    expect(withReturnPath(from, from)).toBe(from);
    expect(withReturnPath(from, `/sign-in?next=${encodeURIComponent(from)}`)).toBe(from);
  });

  it("leaves the link alone without a page worth going back to", () => {
    for (const from of ["/", "", null, undefined, "/sign-in", "//evil.example"]) {
      expect(withReturnPath("/sign-in?plan=team", from)).toBe("/sign-in?plan=team");
    }
  });
});
