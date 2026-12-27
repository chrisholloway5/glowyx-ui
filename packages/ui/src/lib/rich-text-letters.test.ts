import { describe, expect, it } from "vitest";
import { quickest } from "../../test/quickest.js";
import { plainText } from "./rich-text-letters.js";

describe("the letters alone", () => {
  it("are those that a browser shows", () => {
    expect(plainText("<p>1 < 2 &amp; 3 > 2</p><p>x&#x1F41D;y&apos;s</p>", "html")).toBe(
      "1 < 2 & 3 > 2\nx🐝y's",
    );
    expect(plainText("a<!-- > b --><style>p{}</style><SCRIPT>x</p>y</SCRIPT >c", "html")).toBe(
      "ac",
    );
    // A browser ends a comment here too.
    expect(plainText("a<!-- b --!>c<!-->d", "html")).toBe("acd");
    // Only what is written twice comes out as a sign.
    expect(plainText("&amp;lt;b&amp;gt;", "html")).toBe("&lt;b&gt;");
  });

  it("have no half signs, and nothing that belongs to JavaScript", () => {
    expect(plainText("a&#xD800;b&#0;c&#x110000;d&#99999999999999999999;", "html")).toBe(
      "a\ufffdb\ufffdc\ufffdd\ufffd",
    );
    expect(plainText("&constructor;&toString;", "html")).toBe("&constructor;&toString;");
  });

  it.each(["<script", "<!--", "<", "</p ", "<p", "&", "&#", "<p title='"])(
    "come at once from a text that repeats %s",
    (part) => {
      const long = part.repeat(200_000 / part.length);
      expect(quickest(500, () => void plainText(long, "html"))).toBeLessThan(500);
    },
  );
});
