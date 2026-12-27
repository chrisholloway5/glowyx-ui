import { describe, expect, it } from "vitest";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { addressesIn, madeUpLinks, sectionsOn } from "./made-up-links.ts";

const fits = (code: string, address: string) =>
  addressesIn(code).some((pattern) => pattern.test(address));

describe("addressesIn", () => {
  it("finds the addresses that some code names, whole", () => {
    const code = `<TabNavLink href="/boat/log">Log</TabNavLink>; const home = { href: "/" };`;
    expect(fits(code, "/boat/log")).toBe(true);
    expect(fits(code, "/")).toBe(true);
    expect(fits(code, "/boat")).toBe(false);
    expect(fits(code, "/boat/log/1")).toBe(false);
  });

  it("takes any value where the code puts one in", () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the code of an example
    const code = "<a href={`/shop/${page.toLowerCase()}`}>";
    expect(fits(code, "/shop/orders")).toBe(true);
    expect(fits(code, "/shop/")).toBe(false);
    expect(fits(code, "/orders")).toBe(false);
  });

  it("takes each of them where a made one begins with a value", () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the code of an example
    const code = 'const to = { "@": "/people", "#": "/topics" }; <a href={`${to[sign]}/${id}`}>';
    expect(fits(code, "/people/jonas")).toBe(true);
    expect(fits(code, "/topics/accounts")).toBe(true);
    expect(fits(code, "/topics/")).toBe(false);
    expect(fits(code, "/orders/accounts")).toBe(false);
  });

  it("takes what stands under an address with a slash at its end, where the two are only put together", () => {
    const path = 'const path = "/goods/"; const home = "/"; const other = "/orders";';
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the code of a section
    const code = [path, "<a href={`${path}${product.slug}`}>"].join(" ");
    expect(fits(code, "/goods/mug")).toBe(true);
    expect(fits(code, "/goods/mug?size=large")).toBe(true);
    expect(fits(code, "/orders/mug")).toBe(false);
    expect(fits(code, "/mug")).toBe(false);
    expect(fits(path, "/goods/mug")).toBe(false);
  });

  it("takes any value where a data file leaves a place for one", () => {
    const code =
      'const ways = { pay: "/orders/{number}/pay", problem: "/orders/{number}/problem?what=broken" };';
    expect(fits(code, "/orders/5306/pay")).toBe(true);
    expect(fits(code, "/orders/5306/problem?what=broken")).toBe(true);
    expect(fits(code, "/orders/5306/problem?what=missing")).toBe(false);
    expect(fits(code, "/orders/5306")).toBe(false);
    expect(fits(code, "/orders//pay")).toBe(false);
  });

  it("finds the parts of a page that some code names", () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the code of a template
    const code = '<a href="#prices">Prices</a>; <a href={`#${id}`}>';
    expect(fits(code, "#prices")).toBe(true);
    expect(fits(code, "#anything")).toBe(true);
    expect(fits('<a href="#prices">', "#anything")).toBe(false);
  });

  it("lets a component add to what stands after the question mark, as Plan Action adds the period", () => {
    const code = `["/start?plan=house", "/buy", "/buy/more#pay", "#prices"]`;
    expect(fits(code, "/start?plan=house&period=year")).toBe(true);
    expect(fits(code, "/buy?period=year")).toBe(true);
    expect(fits(code, "/buy/more?period=year#pay")).toBe(true);
    expect(fits(code, "/start?plan=town&period=year")).toBe(false);
    expect(fits(code, "/buyer?period=year")).toBe(false);
    expect(fits(code, "?period=year#prices")).toBe(false);
  });

  it("leaves other sites and plain words alone", () => {
    expect(addressesIn(`"//example.com/a" "https://example.com/" "and/or"`)).toEqual([]);
  });
});

describe("sectionsOn", () => {
  it("finds the sections that a stage draws, each once", () => {
    const stage = `import { DocsPage } from "../blocks/docs-page/docs-page";
import { path } from "../blocks/docs-page/docs-page-data";
import { SiteFooterDocs } from "@/blocks/site-footer-docs/site-footer-docs";
import { Button } from "glowyx-ui";`;
    expect(sectionsOn(stage)).toEqual(["docs-page", "site-footer-docs"]);
    expect(sectionsOn("")).toEqual([]);
  });
});

describe("madeUpLinks", () => {
  const items = [
    { kind: "component", id: "tab-nav" },
    { kind: "block", id: "shop-home" },
    { kind: "lib", id: "look" },
  ] as unknown as Item[];
  const of = madeUpLinks(items, ({ id }) => [`<a href="/${id}/part">`]);

  it("knows the page of a piece, and both pages of a template", () => {
    const [address] = of("docs/components/tab-nav/index.html");
    expect(address?.test("/tab-nav/part")).toBe(true);
    expect(address?.test("/shop-home/part")).toBe(false);
    expect(of("docs/blocks/shop-home/index.html")).toHaveLength(1);
    expect(of("blocks/shop-home/index.html")).toHaveLength(1);
  });

  it("puts an address together from two files of a piece", () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the code of a section
    const files = ['export const path = "/goods/";', "<a href={`${path}${slug}`}>"];
    const found = madeUpLinks(items, () => files)("blocks/shop-home/index.html");
    expect(found.some((address) => address.test("/goods/mug"))).toBe(true);
  });

  it("allows none on any other page", () => {
    expect(of("index.html")).toEqual([]);
    expect(of("docs/components/index.html")).toEqual([]);
  });
});
