import { describe, expect, it } from "vitest";
import { type FeedEntry, type FeedOptions, toAtom } from "./feed-xml.js";

const entry = (id: string, more: Partial<FeedEntry> = {}): FeedEntry => ({
  id,
  url: `/changelog/${id}`,
  title: `Version ${id}`,
  updated: "2026-03-01",
  ...more,
});

const text = (entries: FeedEntry[], more: Partial<FeedOptions> = {}) =>
  toAtom({
    title: "Quillfen: what is new",
    url: "https://quillfen.example/changelog",
    feedUrl: "https://quillfen.example/feed.xml",
    entries,
    ...more,
  });

/** Read as a feed reader does. */
function feed(...args: Parameters<typeof text>) {
  const xml = new DOMParser().parseFromString(text(...args), "application/xml");
  expect(xml.querySelector("parsererror")?.textContent).toBeUndefined();
  return xml;
}
const all = (xml: Document, selector: string) =>
  [...xml.querySelectorAll(selector)].map((element) => element.textContent);

describe("toAtom", () => {
  it("escapes an ampersand and drops what XML forbids", () => {
    const xml = feed([
      entry("1", { title: "Cut & paste\u0000\u0008 <b>\uD800 😀", categories: ['"New" & better'] }),
    ]);
    expect(all(xml, "entry > title")).toEqual(["Cut & paste <b> 😀"]);
    expect(xml.querySelector("category")?.getAttribute("term")).toBe('"New" & better');
  });

  it("puts the newest first and takes the feed's date from the last change", () => {
    const xml = feed([
      entry("old", { published: "2026-01-01", updated: "2026-04-02T10:00:00+02:00" }),
      entry("new", { published: "2026-03-01" }),
    ]);
    expect(all(xml, "entry > title")).toEqual(["Version new", "Version old"]);
    expect(all(xml, "feed > updated")).toEqual(["2026-04-02T08:00:00Z"]);
    expect(all(xml, "entry > published")).toEqual(["2026-03-01T00:00:00Z", "2026-01-01T00:00:00Z"]);
  });

  it("makes relative addresses whole, in tags and nowhere else", () => {
    const html =
      '<a href="/help?a=1&amp;b=2">Help</a><a href=\'#lists\'>x</a><a href="mailto:a@b.example">m</a>' +
      '<img alt="a > b" src="shot.png" srcset="shot.png 1x, /big.png 2x"><code>href="/no"</code>';
    const xml = feed([entry("3.2", { html })]);
    expect(xml.querySelector("entry > link")?.getAttribute("href")).toBe(
      "https://quillfen.example/changelog/3.2",
    );
    expect(all(xml, "content")[0]).toBe(
      '<a href="https://quillfen.example/help?a=1&amp;b=2">Help</a>' +
        "<a href='https://quillfen.example/changelog/3.2#lists'>x</a><a href=\"mailto:a@b.example\">m</a>" +
        '<img alt="a > b" src="https://quillfen.example/changelog/shot.png" ' +
        'srcset="https://quillfen.example/changelog/shot.png 1x, https://quillfen.example/big.png 2x">' +
        '<code>href="/no"</code>',
    );
  });

  it("reads tags without quotation marks, and leaves an attribute's own text alone", () => {
    const html = `<p title=' href="/no"'><a class=x href=/help>Help</a><img src=a/b.png alt="">`;
    expect(all(feed([entry("1", { html })]), "content")[0]).toBe(
      `<p title=' href="/no"'><a class=x href="https://quillfen.example/help">Help</a>` +
        '<img src="https://quillfen.example/changelog/a/b.png" alt="">',
    );
  });

  it("keeps an entry's id when its title and address change", () => {
    const id = (more: Partial<FeedEntry>) => all(feed([entry("3 2", more)]), "entry > id");
    expect(id({ title: "Mended", url: "/new" })).toEqual(id({}));
    expect(id({})).toEqual(["https://quillfen.example/feed.xml#3%202"]);
    expect(all(feed([entry("urn:uuid:1-2")]), "entry > id")).toEqual(["urn:uuid:1-2"]);
  });

  it("names the entry whose date can't be read, or whose id comes twice", () => {
    for (const updated of ["2026-02-30", "March 1", "", new Date("x"), Number.NaN]) {
      expect(() => text([entry("3.1", { updated })])).toThrow(/entry "3\.1"/);
    }
    expect(() => text([entry("3.1"), entry("3.1")])).toThrow(/id "3\.1"/);
  });

  it("is a feed without entries too, by somebody", () => {
    const xml = feed([], { lang: "en-GB" });
    expect(all(xml, "feed > updated")).toEqual(["1970-01-01T00:00:00Z"]);
    expect(all(xml, "author > name")).toEqual(["Quillfen: what is new"]);
    expect(xml.documentElement.getAttribute("xml:lang")).toBe("en-GB");
  });
});
