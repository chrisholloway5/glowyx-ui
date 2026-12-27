import { describe, expect, it } from "vitest";
import { after } from "../../test/rich-text.js";
import { richTextFeatures } from "../components/ui/rich-text-editor.js";
import { $paste, isPictureOfText } from "./rich-text-paste.js";

const options = { allowed: new Set(richTextFeatures), pictures: true };
const pasted = (text: string, html: string, plain = "") =>
  after(text, () => void $paste(html, plain, options));

describe("what is pasted", () => {
  it("becomes items in a list within a list", () => {
    const list = "<ul><li>a<ul><li>de|ep</li><li>x</li></ul></li></ul>";
    const out = pasted(list, "<p>one</p><h2>two</h2><p>three</p>");
    expect(
      out
        .replace(/<[^>]*>/g, " ")
        .trim()
        .split(/\s+/),
    ).toEqual(["a", "deone", "two", "threeep", "x"]);
  });

  it("goes to the end where there is no caret", () => {
    expect(pasted("<p>One</p>", "", "two")).toBe("<p>Onetwo</p>");
    expect(pasted("<p>One</p>", "<p>Two</p><p>Three</p>")).toBe("<p>OneTwo</p><p>Three</p>");
  });

  it("is letters in code, also when only HTML comes", () => {
    const code = "<pre><code>dig(|)</code></pre>";
    expect(pasted(code, "<b>1</b>", "1")).toBe("<pre><code>dig(1)</code></pre>");
    expect(pasted(code, "<p>1,</p><p>2 &lt; 3</p>")).toContain("dig(1,\n2 &lt; 3)");
  });

  it("keeps the words of a link, and links an address", () => {
    const link = '<a href="https://example.com/">The bench</a>';
    expect(pasted("<p>See |</p>", link, "https://example.com/")).toBe(`<p>See ${link}</p>`);
    expect(pasted("<p>See |</p>", "<b>example.com</b>", "https://example.com")).toBe(
      '<p>See <a href="https://example.com">https://example.com</a></p>',
    );
    expect(pasted("<p>|bench|</p>", link, "https://example.com/")).toBe(
      '<p><a href="https://example.com/">bench</a></p>',
    );
  });

  it("is refused when it is only a picture that may not come along", () => {
    const answers: boolean[] = [];
    const plain = { allowed: new Set(richTextFeatures), pictures: false };
    for (const html of ['<img src="https://example.com/a.png">', "<p><image></p>", "<p></p>"]) {
      after("<p>One|</p>", () => answers.push($paste(html, "", plain)));
    }
    expect(answers).toEqual([false, true, true]);
  });
});

it("knows a picture of the text from a file that was copied", () => {
  const data = (text: string) => ({ getData: () => text }) as unknown as DataTransfer;
  const file = new File(["x"], "bench.png", { type: "image/png" });
  expect(isPictureOfText([file], data("1\t2\r\n3\t4"))).toBe(true);
  expect(isPictureOfText([file], data("C:\\Garden\\bench.png"))).toBe(false);
  expect(isPictureOfText([file], data(" "))).toBe(false);
});
