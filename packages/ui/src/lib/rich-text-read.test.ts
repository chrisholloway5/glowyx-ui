import { describe, expect, it } from "vitest";
import { quickest } from "../../test/quickest.js";
import { additions, through } from "../../test/rich-text.js";
import { isInlineHtml } from "./rich-text-read.js";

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

describe("marks", () => {
  const line = (html: string) => through(`<p>${html}</p>`).slice(3, -4);

  it.each([
    ["<b>a</b><strong>b</strong>", "<strong>ab</strong>"],
    ["<i>a</i><em>b</em>", "<em>ab</em>"],
    ["<ins>a</ins><u>b</u>", "<u>ab</u>"],
    ["<del>a</del><strike>b</strike><s>c</s>", "<s>abc</s>"],
    ["<kbd>a</kbd><samp>b</samp><tt>c</tt>", "<code>abc</code>"],
    ['<span style="font-weight:bolder">a</span>b', "<strong>a</strong>b"],
    ['<span style="font-weight:600">a</span>b', "<strong>a</strong>b"],
    ['<b>a<span style="font-weight:400">b</span></b>', "<strong>a</strong>b"],
    ['<span style="font-style:oblique">a</span>b', "<em>a</em>b"],
    ['<i>a<span style="font-style:normal">b</span></i>', "<em>a</em>b"],
    ['<span style="text-decoration:underline line-through">a</span>b', "<u><s>a</s></u>b"],
  ])("are read from %s", (html, wanted) => {
    expect(line(html)).toBe(wanted);
  });

  it("aren't those that a heading and a link have by themselves", () => {
    expect(through('<h2 style="font-weight:700">a</h2>')).toBe("<h2>a</h2>");
    const link = '<a href="https://example.com/">a</a>';
    expect(line(link.replace(" ", ' style="text-decoration:underline" '))).toBe(link);
  });

  it("are left out where they aren't allowed, and links too", () => {
    const html = '<p><b>a</b> <i>b</i> <a href="https://example.com/">c</a></p>';
    expect(through(html, { features: ["italic"] })).toBe("<p>a <em>b</em> c</p>");
  });
});

describe("a link", () => {
  it("opens a new tab when it did, and is none without an address", () => {
    const blank = '<p><a href="https://example.com/" target="_blank" rel="noopener">a</a></p>';
    expect(through(blank)).toBe(blank);
    expect(through(blank.replace("_blank", "other"))).toBe(
      '<p><a href="https://example.com/">a</a></p>',
    );
    expect(through("<p><a>a</a> <a href>b</a></p>")).toBe("<p>a b</p>");
  });

  it("is one through the marks in it, and two beside another", () => {
    const [one, two] = ["https://example.com/1", "https://example.com/2"];
    const html = `<p><a href="${one}">a<strong>b</strong></a><a href="${two}">c</a></p>`;
    expect(through(html)).toBe(html);
  });
});

describe("spaces", () => {
  it("are those that a browser shows", () => {
    expect(through("<p>\n  a \t b\r\n <b> c</b><br> d  </p>  ")).toBe(
      "<p>a b <strong>c</strong><br>d</p>",
    );
    expect(through("<p>a<br><br></p>")).toBe("<p>a<br><br></p>");
    expect(through("a <!-- x --> b<div>c</div> d")).toBe("<p>a b</p><p>c</p><p>d</p>");
  });

  it("are kept where they are meant", () => {
    for (const how of ["pre-wrap", "break-spaces"]) {
      expect(
        through(`<p style="white-space:${how}">a\r\nb<i style="white-space:normal">\nc</i></p>`),
      ).toBe("<p>a<br>b<em> c</em></p>");
    }
    expect(through("<pre>a\nb</pre>", { features: [] })).toBe("<p>a<br>b</p>");
  });
});

describe("blocks", () => {
  it.each([
    ["<h1>a</h1><h3>b</h3><h6>c</h6>", "<h2>a</h2><h3>b</h3><h3>c</h3>"],
    ["<blockquote><p>a</p><p>b</p></blockquote>", "<blockquote>a<br>b</blockquote>"],
    ["<blockquote>a<hr>b</blockquote>", "<blockquote>a</blockquote><hr><blockquote>b</blockquote>"],
    ["<table><tr><td>a</td><th>b</th></tr><tr><td>c</td></tr></table>", "<p>a b</p><p>c</p>"],
    ["<table><tr><td><p>a</p></td><td>b</td></tr></table>", "<p>a</p><p>b</p>"],
    ["<section>a<article>b</article></section>", "<p>a</p><p>b</p>"],
    ["<p>a<span hidden>b</span><span style='display:none'>c</span></p>", "<p>a</p>"],
    ["<p>a</p><br class='Apple-interchange-newline'>", "<p>a</p>"],
    ["<p>a<button>b</button><svg><text>c</text></svg></p>", "<p>a</p>"],
    [
      '<pre><code class="x language-c++">a</code></pre>',
      '<pre><code class="language-c++">a</code></pre>',
    ],
  ])("of %s", (html, wanted) => {
    expect(through(html)).toBe(wanted);
  });

  it("are paragraphs where they aren't allowed", () => {
    const html = "<h2>a</h2><ul><li>b</li></ul><hr><blockquote>c</blockquote><pre>d</pre>";
    expect(through(html, { features: [] })).toBe("<p>a</p><p>b</p><p>c</p><p>d</p>");
    expect(through(item(1, "·", "a") + item(1, "1.", "b"), { features: ["numbers"] })).toBe(
      "<p>a</p><ol><li>b</li></ol>",
    );
  });
});

it("knows a part of a line from lines", () => {
  for (const html of ["a <b>b</b>", "<span>a</span><meta charset=utf-8>"]) {
    expect(isInlineHtml(html), html).toBe(true);
  }
  for (const html of ["<p>a</p>", "a<br>b", "<ul><li>a</li></ul>", "<h2>a</h2>"]) {
    expect(isInlineHtml(html), html).toBe(false);
  }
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

it("shows a node of an app no script and no style, whose letters it would take for its own", () => {
  const mention = '<span data-person="7">Ada<style>p{}</style><script>x()</script></span>';
  expect(through(mention, { additions })).toBe('<p><span data-person="7">Ada</span></p>');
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
