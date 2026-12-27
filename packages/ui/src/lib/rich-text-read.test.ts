import { describe, expect, it } from "vitest";
import { quickest } from "../../test/quickest.js";
import { through } from "../../test/rich-text.js";

const item = (level: number, marker: string, words: string) =>
  `<p class=MsoListParagraph style='margin-left:${level * 36}pt;mso-list:l0 level${level} lfo1'><![if !supportLists]><span style='mso-list:Ignore'>${marker}<span>&nbsp;&nbsp;</span></span><![endif]>${words}<o:p></o:p></p>`;

describe("what a word processor copies", () => {
  it("keeps the levels of a list", () => {
    expect(
      through(
        item(1, "·", "Tools") +
          item(2, "o", "Spade") +
          item(2, "o", "Rake") +
          item(3, "§", "Wood") +
          item(1, "·", "Seeds"),
      ),
    ).toBe(
      "<ul><li>Tools<ul><li>Spade</li><li>Rake<ul><li>Wood</li></ul></li></ul></li><li>Seeds</li></ul>",
    );
  });

  it("puts numbers under points, and begins again below another paragraph", () => {
    expect(
      through(
        `${item(1, "·", "Dig")}${item(2, "a.", "Deep")}${item(2, "b.", "Wide")}<p>Then</p>${item(3, "o", "Rest")}`,
      ),
    ).toBe(
      "<ul><li>Dig<ol><li>Deep</li><li>Wide</li></ol></li></ul><p>Then</p><ul><li>Rest</li></ul>",
    );
  });

  it("puts points of one level beside each other, also where levels are left out", () => {
    const list = (...items: [number, string][]) =>
      through(items.map(([level, words]) => item(level, "·", words)).join(""));
    expect(list([3, "a"], [3, "b"], [3, "c"])).toBe("<ul><li>a</li><li>b</li><li>c</li></ul>");
    expect(list([1, "a"], [3, "b"], [3, "c"], [2, "d"], [3, "e"], [1, "f"])).toBe(
      "<ul><li>a<ul><li>b</li><li>c</li><li>d<ul><li>e</li></ul></li></ul></li><li>f</li></ul>",
    );
    expect(list([2, "a"], [1, "b"])).toBe("<ul><li>a</li><li>b</li></ul>");
    // There is none below the first.
    expect(list([0, "a"])).toBe("<ul><li>a</li></ul>");
  });

  it("keeps a picture in a point, and the words around it apart", () => {
    const image = '<img src="https://example.com/a.png" alt="A">';
    expect(through(item(1, "·", `a${image}b`) + item(1, "·", "c"))).toBe(
      `<ul><li>a<br>b</li></ul>${image}<ul><li>c</li></ul>`,
    );
  });

  it("leaves out what the program says about itself", () => {
    expect(through("<xml><w:Author>Ines</w:Author></xml><p>Dig<o:p></o:p></p>")).toBe("<p>Dig</p>");
  });
});

it("keeps the empty lines at both ends of code", () => {
  const code = "<pre><code>\n\na\n\n</code></pre>";
  expect(through(code)).toBe(code);
});

it("leaves out of code what doesn't show either", () => {
  expect(through("<pre>a<script>x</script><br>b</pre>")).toBe("<pre><code>a\nb</code></pre>");
});

it("writes no mark around nothing", () => {
  expect(through("<p>a<b> </b></p>")).toBe("<p>a</p>");
  expect(through("<p>a <i> <br></i></p>")).toBe("<p>a</p>");
});

describe("a list", () => {
  it("keeps an empty item before a list in a list", () => {
    const list = "<ul><li></li><li><br><ol><li>a</li></ol></li></ul>";
    expect(through(list)).toBe(list);
  });

  it("keeps what stands in it without an item", () => {
    expect(
      through("<ul> <li>a</li> b <b>c</b><ul><li>d</li></ul> <!-- x --> <li></li> </ul>"),
    ).toBe("<ul><li>a</li><li>b <strong>c</strong><ul><li>d</li></ul></li><li></li></ul>");
  });

  it("begins with a number that a list can have", () => {
    expect(through('<ol start="99999999999999999999"><li>a</li></ol>')).toBe("<ol><li>a</li></ol>");
    expect(through('<ol start="-3"><li>a</li></ol>')).toBe('<ol start="-3"><li>a</li></ol>');
  });
});

describe("names that a script would fall for", () => {
  it("don't stand in for the page", () => {
    const image = '<img name="body">';
    for (const html of [image, image + image, '<form name="body"></form>']) {
      expect(through(`${html}<p>Text</p>`)).toBe("<p>Text</p>");
    }
  });
});

describe("a picture", () => {
  it("has an address on the web, or is a picture itself", () => {
    const image = (src: string) => through(`<img src="${src}" alt="A rose">`);
    expect(image("https://example.com/a.jpg")).toContain("https://example.com/a.jpg");
    expect(image("data:image/png;base64,AAAA")).toContain("data:image/png;base64,AAAA");
    for (const src of [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "data:image/svg+xml,<svg onload='alert(1)'/>",
      "vbscript:x",
      "da\nta:image/svg+xml,<svg/>",
      "&#1;data:image/svg+xml,<svg/>",
    ]) {
      expect(image(src), src).toBe("");
    }
  });

  it("comes after the list that it stands in", () => {
    const image = '<img src="https://example.com/a.jpg" alt="A">';
    expect(through(`<ul><li>a${image}b</li><li>c<ol><li>d${image}</li></ol></li></ul>`)).toBe(
      `<ul><li>a<br>b</li><li>c<ol><li>d</li></ol></li></ul>${image}${image}`,
    );
  });
});

it("reads a long row of spaces at once", () => {
  const html = `<p style="white-space:pre">a${" ".repeat(50_000)}b </p>`;
  expect(quickest(1000, () => void through(html))).toBeLessThan(1000);
});

it("takes a smiley for the letters that it draws", () => {
  const smiley = (alt: string) =>
    through(`<p>Hi <b><img src="https://example.com/s.png" alt="${alt}"></b>!</p>`, {
      features: ["bold"],
    });
  for (const sign of ["😀", "👩🏽‍🌾", "❤️", "🇨🇭"]) {
    expect(smiley(sign)).toBe(`<p>Hi <strong>${sign}</strong>!</p>`);
  }
  expect(through('<pre>a <img src="s.png" alt="😀"><img src="s.png" alt="Logo"></pre>')).toBe(
    "<pre><code>a 😀</code></pre>",
  );
  for (const words of ["Logo", "", "1", "😀 Logo"]) expect(smiley(words)).toBe("<p>Hi !</p>");
});

describe("Lexical's JSON", () => {
  const json = (...children: object[]) => JSON.stringify({ root: { type: "root", children } });
  const letters = (text: string) => ({ type: "text", version: 1, text });

  it("may have letters and links outside of a paragraph", () => {
    const link = { type: "link", version: 1, url: "javascript:x", children: [letters("two")] };
    const block = { type: "paragraph", version: 1, children: [letters("three")] };
    expect(through(json(letters("one "), link, block), { json: true })).toBe(
      "<p>one two</p><p>three</p>",
    );
  });

  it("can't bring class names along as the language of code", () => {
    const code = (language: string) =>
      through(json({ type: "code", version: 1, language, children: [letters("x")] }), {
        json: true,
      });
    expect(code("c++")).toBe('<pre><code class="language-c++">x</code></pre>');
    expect(code("ts fixed inset-0")).toBe("<pre><code>x</code></pre>");
  });
});
