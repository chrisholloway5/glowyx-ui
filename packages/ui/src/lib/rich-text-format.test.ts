import { describe, expect, it } from "vitest";
import { additions, through } from "../../test/rich-text.js";
import { linkAddress, pictureAddress } from "./rich-text-format.js";

describe("an address", () => {
  it("is checked as a browser reads it", () => {
    const svg = "image/svg+xml,<svg onload='alert(1)'/>";
    for (const address of [`da\nta:${svg}`, `\u0001data:${svg}`, " \tDATA:text/html,x"]) {
      expect(pictureAddress(address), JSON.stringify(address)).toBeNull();
    }
    expect(pictureAddress("DATA:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
  });

  it("has nothing in front that another program may cut off", () => {
    for (const address of ["\u00a0javascript:alert(1)", "\ufeffjavascript:x", "a b:c"]) {
      expect(linkAddress(address), JSON.stringify(address)).toBeNull();
      expect(pictureAddress(address), JSON.stringify(address)).toBeNull();
    }
    for (const address of ["/a:b", "?a:b", "#a:b", "help/a:b", "mailto:ines@example.com"]) {
      expect(linkAddress(address)).toBe(address);
    }
  });
});

describe("a node of somebody else's", () => {
  it("goes out as it came in, and its words are escaped", () => {
    for (const html of [
      '<p>Ask <strong><span data-person="1">@Ines &lt;b&gt;</span></strong> now</p>',
      '<p>a <mark>b <a href="https://example.com">c</a> <em>d</em> </mark>e</p>',
      "<p>a</p><video></video><p>b</p>",
      '<ul><li><span data-person="&quot;&gt;x">y</span></li></ul>',
      "<video></video>",
    ]) {
      expect(through(html, { additions })).toBe(html);
    }
  });

  it("has no end where nothing can stand in it", () => {
    const html = '<p>a <img class="smiley"> b</p>';
    expect(through(html, { additions })).toBe(html);
  });

  it("keeps lines apart, and gives a picture and a video room after it", () => {
    const image = '<img src="https://example.com/a.png" alt="A">';
    expect(
      through(`<aside><p>a</p>${image}<ul><li>b</li><li>c</li></ul><h2>d</h2></aside>`, {
        additions,
      }),
    ).toBe(`<aside>a<br>b<br>c<br>d</aside>${image}`);
    expect(through("<ul><li>a<video></video>b</li></ul>", { additions })).toBe(
      "<ul><li>a<br>b</li></ul><video></video>",
    );
  });

  it("is nothing when no letter is left in it", () => {
    for (const html of ["<mark></mark>", "<mark><mark></mark></mark>", "<mark><br></mark>"]) {
      expect(through(`<p>${html}</p>`, { additions }), html).toBe("");
    }
    const smiley = '<p><mark><img class="smiley"></mark></p>';
    expect(through(smiley, { additions })).toBe(smiley);
    expect(through("<aside></aside>", { additions })).toBe("<aside><br></aside>");
    expect(through("<ul><li><mark></mark></li><li>a</li></ul>", { additions })).toBe(
      "<ul><li></li><li>a</li></ul>",
    );
  });

  it("isn't read where nobody sees it", () => {
    expect(through('<p>a<mark hidden="">b</mark></p>', { additions })).toBe("<p>a</p>");
  });

  it("isn't there for an editor that doesn't know it", () => {
    expect(through('<p>Ask <span data-person="1">@Ines</span> <mark>now</mark></p>')).toBe(
      "<p>Ask @Ines now</p>",
    );
  });
});
