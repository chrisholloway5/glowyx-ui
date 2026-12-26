import { describe, expect, it } from "vitest";
import { completeMarkdown, splitMarkdownBlocks } from "./complete-markdown.js";

/** An answer with a bit of everything, but for reference links. */
const sample = `# Baking **bread** at home

You need *flour*, water and \`salt\`. The [baker's guide](https://bread.example/a_(b)?c=*d "Read *it*") says 2 * 3 cups,
and ***never*** more. ~~Sugar~~ isn't needed: see snake_case and 5 \\* 4.

1. Mix **all of it**, then _wait_.

2. Bake it:

   \`\`\`js
   const oven = { "**hot**": \`220\` };

   bake(oven);
   \`\`\`

3. Eat.
   - with __butter__
   - or not

![A **loaf**](https://bread.example/loaf.png)

| What | How *much* |
| --- | --- |
| **Flour** | \`500 g\` |

> A quote with **weight**
> over two lines.

~~~~md
~~~
* no list

**no bold**
~~~~

<details>
<summary>More</summary>

Some **more**.

</details>

Here is what is left:
- crumbs
- the *smell*
`;

const prefixes = Array.from({ length: sample.length + 1 }, (_, i) => sample.slice(0, i));

/** What is left of a text without all that is whole in it. A mark in there is one that shows. */
function leftOver(text: string): string {
  let rest = text
    .replace(/^ *(~{3,}|`{3,}).*\n(?:[\s\S]*?\n)?? *\1 *$/gm, "")
    .replace(/(`+)(?!`)[\s\S]*?[^`]\1(?!`)/g, "")
    .replace(/\\\*| \* |^ *> |!?\[[^[\]]*\]\((?:\([^)]*\)|"[^"]*"|[^()"])*\)|<[^<>]*>/gm, (part) =>
      part.includes("](") ? part.slice(part.indexOf("[") + 1, part.indexOf("](")) : "",
    )
    // Words in brackets, whose address may still come: "[1]" is a text as well.
    .replace(/\[[^[\]]*\]$/, "");
  for (const mark of [
    /\*\*\*(?=\S)([^*]*)\*\*\*/g,
    /\*\*(?=\S)([^*]*)\*\*/g,
    /\*(?=\S)([^*]*)\*/g,
  ]) {
    rest = rest.replace(mark, "$1");
  }
  return rest.replace(/~~([^~]*)~~|__([^_]*)__|\b_([^_]*)_\b/g, "").replace(/[a-z]_[a-z]?/g, "");
}

describe("completeMarkdown", () => {
  it.each([
    ["a **b", "a **b**"],
    ["a __b", "a __b__"],
    ["a *b", "a *b*"],
    ["a _b", "a _b_"],
    ["a ~~b", "a ~~b~~"],
    ["***a", "***a***"],
    ["**a *b", "**a *b***"],
    ["**a _b", "**a _b_**"],
    ["**a `b", "**a `b`**"],
    ["# A **b", "# A **b**"],
    ["- a\n- **b", "- a\n- **b**"],
    // A footnote has words, and so has a line that only looks like an address.
    ["[^1]: **b", "[^1]: **b**"],
    ["[Note]: **b", "[Note]: **b**"],
    ["> *a\n> b", "> *a\n> b*"],
    ["> *a\n>", "> *a*\n"],
    // Chinese has no spaces around bold words.
    ["这**粗", "这**粗**"],
  ])("closes %j", (text, whole) => {
    expect(completeMarkdown(text)).toBe(whole);
  });

  it.each([
    ["**a*", "**a**"],
    ["***a*", "***a***"],
    ["***a**", "***a***"],
    ["**a *b*", "**a *b***"],
    ["~~a~", "~~a~~"],
    ["``a`", "``a``"],
    ["这**粗*", "这**粗**"],
    ["```js\na\n``", "```js\na\n```"],
  ])("goes on with an end that has half arrived: %j", (text, whole) => {
    expect(completeMarkdown(text)).toBe(whole);
  });

  it.each([
    ["a **", "a "],
    ["a **_", "a "],
    ["a **[", "a "],
    ["a **`", "a "],
    ["(*", "("],
    ["这是**", "这是"],
    ["~~", ""],
    // A heading, until the words of the point come.
    ["You need:\n-", "You need:\n"],
    ["You need\n==", "You need\n"],
    // A point or bold, nobody knows yet.
    ["a **b\n*", "a **b**\n"],
    ["- *", "- "],
    ["- a\n  1. *", "- a\n  1. "],
    ["> - *", "> - "],
    ["- [", "- "],
    ["- [x", "- "],
  ])("leaves out marks that have nothing behind them yet: %j", (text, whole) => {
    expect(completeMarkdown(text)).toBe(whole);
  });

  it("puts the end before a space, where it still counts", () => {
    expect(completeMarkdown("**a ")).toBe("**a** ");
    expect(completeMarkdown("**a\n")).toBe("**a**\n");
    expect(completeMarkdown("**a\\")).toBe("**a**");
  });

  it.each([
    ["see [the gui", "see the gui"],
    ["see [the guide](", "see the guide"],
    ["see [the guide](https://a.example/b_c", "see the guide"],
    ['see [the guide](/a "Title wi', "see the guide"],
    ["see **[the *gui", "see **the *gui***"],
    ["![a loaf", "a loaf"],
    ["![a loaf]", "a loaf"],
    ["![a loaf](https://a.exam", "a loaf"],
    ["[![a loaf](/a.png)](https://a.exam", "![a loaf](/a.png)"],
    ["[![a loaf](/a.p", "a loaf"],
    ["so it is [1][2", "so it is [1]"],
    ["so it is [^4", "so it is "],
  ])("keeps only the words of a link that isn't whole: %j", (text, whole) => {
    expect(completeMarkdown(text)).toBe(whole);
  });

  it.each([
    "```js\nconst a = 1;",
    "~~~\n**a",
    "`````\n```\na\n```\nb",
    "```",
    "1. a\n\n   ```js\n   b",
    "> ```\n> a",
    "- ```\n  a\n\n  b",
  ])("closes the fence of %j as it was opened", (text) => {
    const whole = completeMarkdown(text);
    const [mark = ""] = /`{3,}|~{3,}/.exec(text) ?? [];
    expect(whole.startsWith(`${text}\n`)).toBe(true);
    expect(whole.slice(text.length + 1).replace(/^[ >]*/, "")).toBe(mark);
    expect(completeMarkdown(`${whole}\n`)).toBe(`${whole}\n`);
  });

  it("gives the end of a fence the place its beginning has", () => {
    expect(completeMarkdown("1. ```js\n   a")).toBe("1. ```js\n   a\n   ```");
    expect(completeMarkdown("> ```\n> a\n")).toBe("> ```\n> a\n> ```");
    // The quote is over, and its code with it.
    expect(completeMarkdown("> ```\n> a\n\nb **c")).toBe("> ```\n> a\n\nb **c**");
  });

  it.each([
    "2 * 3",
    "2 * 3 * 4",
    "snake_case",
    "a_b_c",
    "5 \\* 4 \\_a",
    "`a ** b` and `_c`",
    "``a ` b``",
    "a [1]",
    "f[0](x and y)",
    "f[0](x (and (y",
    `f[0]${"(".repeat(40)}`,
    "https://a.example/_b_c",
    "<https://a.example/*b>",
    '<a title="*">b</a>',
    "£5*",
    "Name: ____",
    "about ~5 km",
    "a\n\n***\n",
    "a **b\n\nc",
    "| **a | b",
    "    **code",
    "$$\na_{1} * *b",
    "[a]: https://a.example/?b=[*]",
    '[a]: /b_*c\n[d]: <https://a.example/*> "A *b"',
    "<!-- **a",
    "<pre>\n\n**a",
    "",
    "\n",
  ])("leaves %j as it is", (text) => {
    expect(completeMarkdown(text)).toBe(text);
  });

  it("holds back the marks of a quote below words, however many there are", () => {
    for (const marks of [">", "> >", ">>> ", ">".repeat(100_000)]) {
      expect(completeMarkdown(`*a\n${marks}`)).toBe("*a*\n");
    }
  });

  it.each(["[](", "[](a ("])("is quick with %j again and again", (part) => {
    const text = `${part.repeat(20_000)}a b)c`;
    const began = performance.now();
    completeMarkdown(text);
    expect(performance.now() - began).toBeLessThan(1000);
  });

  it("leaves no mark open wherever the text is cut", () => {
    for (const text of prefixes) {
      expect(leftOver(completeMarkdown(text)), JSON.stringify(text.slice(-60))).not.toMatch(
        /[*`~[\]]/,
      );
    }
  });

  it("changes nothing a second time, and nothing in a whole text", () => {
    expect(completeMarkdown(sample)).toBe(sample);
    for (const text of prefixes) {
      const whole = completeMarkdown(text);
      expect(completeMarkdown(whole)).toBe(whole);
    }
  });
});

describe("splitMarkdownBlocks", () => {
  it("cuts between paragraphs, and keeps every sign", () => {
    expect(splitMarkdownBlocks("# A\n\nb\nc\n\n\nd")).toEqual(["# A\n\n", "b\nc\n\n\n", "d"]);
    expect(splitMarkdownBlocks("\n\na\r\n\r\nb\r\n")).toEqual(["\n\na\r\n\r\n", "b\r\n"]);
    expect(splitMarkdownBlocks("")).toEqual([]);
    expect(splitMarkdownBlocks("\n")).toEqual(["\n"]);
  });

  it.each([
    ["code with blank lines", "```js\na\n\n\nb\n```"],
    ["code with tildes", "~~~\na\n\n```\n\nb\n~~~"],
    ["code in more than three marks", "`````md\n```\n\na\n\n```\n\nb\n`````"],
    ["code that isn't closed yet", "```\na\n\nb"],
    ["a loose list", "1. a\n\n2. b\n\n10. c"],
    ["a list with stars", "* a\n\n* b\n\n  * c\n\n* d"],
    ["a list behind its first words", "You need:\n- a\n\n- b"],
    ["a point with a second paragraph", "1. a\n\n   b\n\n   ```\n   c\n\n   d\n   ```\n\n2. e"],
    ["a table", "| a | b |\n| - | - |\n| c | d |"],
    ["a quote with an empty line", "> a\n>\n> b"],
    ["a tag with Markdown inside", "<details>\n<summary>A</summary>\n\nb\n\n</details>"],
    ["a tag in itself", "<div>\n\n<div>\n\na\n\n</div>\n\nb\n\n</div>"],
    [
      "a tag's name in code inside it",
      "<details>\n\n```html\n</details>\n\n```\n\na\n\n</details>",
    ],
    ["a comment", "<!-- a\n\nb -->"],
    ["a formula", "$$\na\n\nb\n$$"],
  ])("keeps %s whole", (_, block) => {
    expect(splitMarkdownBlocks(block)).toEqual([block]);
    if (/isn't closed/.test(_)) return;
    expect(splitMarkdownBlocks(`Before\n\n${block}\n\nAfter`)).toEqual([
      "Before\n\n",
      `${block}\n\n`,
      "After",
    ]);
  });

  it("leaves indented lines with what is above them", () => {
    expect(splitMarkdownBlocks("    a\n\n    b\n\nc")).toEqual(["    a\n\n    b\n\n", "c"]);
  });

  it("doesn't take small tags and addresses for something that has to end", () => {
    for (const line of ["<br>", "a <b>c", "<img src=x>", "<https://a.example>", "<Chart />"]) {
      expect(splitMarkdownBlocks(`${line}\n\nb`), line).toHaveLength(2);
    }
  });

  it("gives one piece when the parts need each other", () => {
    for (const text of ["A [b][c].\n\nD\n\n[c]: https://e.example", "A[^1]\n\n[^1]: b\n\n    c"]) {
      expect(splitMarkdownBlocks(text)).toEqual([text]);
    }
    expect(splitMarkdownBlocks("a\n\n```\n[b]: c\n```\n\nd")).toHaveLength(3);
  });

  it("joined up gives the text, wherever it is cut", () => {
    for (const text of prefixes) expect(splitMarkdownBlocks(text).join("")).toBe(text);
  });

  it("goes on from the last pieces to the same end as from the start", () => {
    for (const step of [1, 3, 17]) {
      let pieces: string[] = [];
      for (const text of prefixes.filter((_, i) => i % step === 0)) {
        const before = pieces;
        pieces = splitMarkdownBlocks(text, before);
        expect(pieces).toEqual(splitMarkdownBlocks(text));
      }
    }
    // An address at the end, which makes one piece of all of them.
    const pieces = splitMarkdownBlocks(sample);
    const text = `${sample}\n[a]: /b`;
    expect(splitMarkdownBlocks(text, pieces)).toEqual([text]);
  });

  it("isn't misled by the pieces of another text", () => {
    const other = splitMarkdownBlocks(sample.replace("Eat", "Share").replace("weight", "words"));
    expect(splitMarkdownBlocks(sample, other)).toEqual(splitMarkdownBlocks(sample));
    expect(splitMarkdownBlocks("- a\n\n- b", ["- a\n\n", "x"])).toEqual(["- a\n\n- b"]);
    expect(splitMarkdownBlocks("", other)).toEqual([]);
  });

  it("looks at the end only, however long the text is", () => {
    const pieces = Array.from({ length: 2000 }, (_, i) => `Paragraph ${i}\n\n`);
    const text = pieces.join("");
    // Pieces that nothing would cut so: they come back as they were given.
    const given = [text.slice(0, -40), ...splitMarkdownBlocks(text.slice(-40))];
    expect(splitMarkdownBlocks(`${text}More`, given)[0]).toBe(given[0]);
  });
});

it("both stay quick with a text made to slow them down", () => {
  for (const part of [
    "*a ",
    "a**b*c",
    "_a *b_ ",
    "[",
    "](",
    "[a](",
    "`a",
    "<a",
    "> ",
    "- ",
    "\\",
    "~~a",
  ]) {
    const text = part.repeat(20_000 / part.length);
    const start = performance.now();
    completeMarkdown(text);
    splitMarkdownBlocks(text);
    expect(performance.now() - start, part).toBeLessThan(1000);
  }
});

it.each([
  ["tabs in code", `~~~\n*${"\t".repeat(100_000)}*`],
  ["backticks", `*${"`".repeat(100_000)}a`],
  ["spaces in front of an address", `[a]:${" ".repeat(100_000)}b c`],
  ["spaces behind an address", `[a]: b "${" ".repeat(100_000)}\u2028`],
])("both are done with a long row of %s", (_, text) => {
  const start = performance.now();
  completeMarkdown(text);
  splitMarkdownBlocks(text);
  expect(performance.now() - start).toBeLessThan(1000);
});
