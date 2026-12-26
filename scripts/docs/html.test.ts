import { expect, it } from "vitest";
import { betweenTags, decoded, withoutScripts } from "./html.ts";

it("reads each sign once", () => {
  expect(decoded("&lt;a href=&quot;/?a&amp;b&quot;&gt; isn&#x27;t")).toBe(`<a href="/?a&b"> isn't`);
  expect(decoded("&amp;lt; &amp;#x27; &amp;amp;")).toBe("&lt; &#x27; &amp;");
  expect(decoded("&nbsp;&")).toBe("&nbsp;&");
});

it("leaves out what is in a script, however its end is written", () => {
  for (const end of ["</script>", "</SCRIPT>", "</script >", "</script\n>"])
    expect(withoutScripts(`<p>1</p><script src="/a.js">if (a < b) "<i>"${end}<p>2</p>`)).toBe(
      '<p>1</p><script src="/a.js"><p>2</p>',
    );
  expect(withoutScripts("<scripts>1</scripts>")).toBe("<scripts>1</scripts>");
});

it("gives the text between the tags", () => {
  expect(betweenTags('<p class="a">One <b>two</b></p>\nthree')).toBe("One two\nthree");
});
