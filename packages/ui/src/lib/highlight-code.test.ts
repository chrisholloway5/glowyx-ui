import { type Color, interpolate, parse, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { defaultThemeCss } from "../../test/themes.js";
import {
  type CodeLanguage,
  type CodeTokenKind,
  codeTokenClasses,
  highlightCode,
} from "./highlight-code.js";

const languages: CodeLanguage[] = [
  ...(["tsx", "json", "css", "html", "bash"] as const),
  ...(["python", "sql", "yaml", "markdown", "diff"] as const),
];

const joined = (code: string, language?: CodeLanguage) =>
  highlightCode(code, language)
    .map((line) => line.map(({ text }) => text).join(""))
    .join("\n");

/** The pieces that aren't plain, as `kind:text`, without the space around them. */
const pieces = (code: string, language: CodeLanguage) =>
  highlightCode(code, language)
    .flat()
    .filter(({ kind }) => kind !== "plain")
    .map(({ kind, text }) => `${kind}:${text.trim()}`);

/** Those that aren't punctuation either. */
const words = (code: string, language: CodeLanguage) =>
  pieces(code, language).filter((piece) => !piece.startsWith("punctuation:"));

describe("highlightCode", () => {
  it("gives back every text when its pieces are joined up", () => {
    // Seeded, so that a failure can be repeated.
    let seed = 20_261_224;
    const next = () => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed / 2_147_483_647;
    };
    const drawnFrom = [
      ..."abZ_09.,;:!?@#$%^&*()[]{}<>/\\|-+=~`'\" \t\n",
      ...["\n", "  ", "/*", "*/", "//", "<!--", "-->", "${", "```", "\n---\n", '"""', "f'", "{{"],
      ...[
        "</",
        "/>",
        "<script>",
        "</script>",
        "<style>",
        "<a b=",
        "<<EOF\n",
        "\nEOF",
        "$(",
        "| \n",
      ],
      ...["é", "日本", "👩‍👧", "\ud800", "\udc00", "\u2028", "\u00a0", "\0"],
      ...["const ", "return", "class", "key: ", "- ", "@media", "+++ ", "@@", "```js\n", "**"],
    ];
    for (let i = 0; i < 1000; i += 1) {
      const text = Array.from(
        { length: Math.floor(next() * 60) },
        () => drawnFrom[Math.floor(next() * drawnFrom.length)],
      ).join("");
      for (const language of languages) {
        // Asked only when it is wrong: ten thousand expectations take seconds.
        if (joined(text, language) !== text) expect(joined(text, language), language).toBe(text);
      }
    }
  });

  it("gives an array for each line, and counts a line end of Windows once", () => {
    expect(highlightCode("a\r\n\r\nb\n", "tsx")).toEqual([
      [{ text: "a", kind: "plain" }],
      [],
      [{ text: "b", kind: "plain" }],
      [],
    ]);
    expect(highlightCode("", "tsx")).toEqual([[]]);
  });

  it.each([undefined, "cobol", "constructor", "__proto__", ""])(
    "leaves a language it doesn't know plain: %s",
    (language) => {
      expect(highlightCode("const a = 1;\n// b", language as CodeLanguage)).toEqual([
        [{ text: "const a = 1;", kind: "plain" }],
        [{ text: "// b", kind: "plain" }],
      ]);
    },
  );

  it("knows the short names, in any case", () => {
    for (const name of ["ts", "js", "jsx", "TypeScript"]) {
      expect(highlightCode("let a", name as CodeLanguage)).toEqual(highlightCode("let a", "tsx"));
    }
    expect(words("def a(): pass", "py")).toEqual(words("def a(): pass", "python"));
  });

  it("leaves more than 200,000 characters plain", () => {
    const [line] = highlightCode("let a;".repeat(40_000), "tsx");
    expect(line).toHaveLength(1);
  });

  it("carries a comment over three lines", () => {
    expect(highlightCode("/* one\ntwo\nthree */ let", "tsx").map(([first]) => first)).toEqual([
      { text: "/* one", kind: "comment" },
      { text: "two", kind: "comment" },
      { text: "three */", kind: "comment" },
    ]);
  });
});

describe("the time it takes", () => {
  const many = 50_000;
  const lines: Record<string, string> = {
    brackets: "[",
    parentheses: "(",
    braces: "{",
    "angle brackets": "<",
    "opened elements": "<a ",
    slashes: "/[",
    quotes: "\"'",
    backslashes: "\\",
    backticks: "`",
    "template expressions": "`${",
    spaces: " ",
    letters: "a",
    "words apart": "a ",
    "dashes of a list": "- ",
    colons: "a:",
    hashes: "#",
    "hashes in words": "a#",
    stars: "*a",
    underscores: "_a ",
    links: "[a](",
    "ends of comments": "/*",
    "html comments": "<!-",
    ampersands: "&",
    digits: "1",
    dots: "1.",
    "f-strings": "f'{",
    "lists of lines": "\n- ",
    fences: "\n```\n~~~",
    heredocs: "<<A\n",
    "lines of spaces": "\n   ",
    "pipes in yaml": "|\n",
    semicolons: ";a",
    "equals signs": "a=",
  };

  it("reads what begins inside a list as fast", () => {
    const text = `[${"a#".repeat(many / 2)}`;
    let took = Number.POSITIVE_INFINITY;
    for (let turn = 0; turn < 3 && took > 700; turn += 1) {
      const start = performance.now();
      highlightCode(text, "yaml");
      took = performance.now() - start;
    }
    expect(took).toBeLessThan(700);
  }, 60_000);

  it("takes a word or a fence of any length", () => {
    // Both go into a pattern, and browsers refuse one that is too long.
    const text = `cat <<${"A".repeat(150_000)}\nb`;
    expect(joined(text, "bash")).toBe(text);
    const ticks = `${"`".repeat(150_000)}\nb`;
    expect(joined(ticks, "markdown")).toBe(ticks);
  });

  it("grows with the text and not faster, whatever stands in it", () => {
    highlightCode("[".repeat(1000), "tsx");
    const slow: string[] = [];
    for (const [name, piece] of Object.entries(lines)) {
      const text = piece.repeat(many / piece.length);
      for (const language of languages) {
        let took = Number.POSITIVE_INFINITY;
        // Again when it was slow: another program may have had the processor.
        for (let turn = 0; turn < 3 && took > 700; turn += 1) {
          const start = performance.now();
          highlightCode(text, language);
          took = performance.now() - start;
        }
        // Anything that isn't linear takes seconds here.
        if (took > 700) slow.push(`${name} in ${language}: ${Math.round(took)} ms`);
      }
    }
    expect(slow).toEqual([]);
  }, 60_000);
});

describe("JavaScript, TypeScript and JSX", () => {
  it("tells words by what stands around them", () => {
    expect(words('import { a, type B } from "./b.js";', "tsx")).toEqual([
      "keyword:import",
      "keyword:type",
      "type:B",
      "keyword:from",
      'string:"./b.js"',
    ]);
    expect(words("const type = get(from.of, null) ?? 0x1F;", "tsx")).toEqual([
      "keyword:const",
      "function:get",
      "property:of",
      "number:null",
      "number:0x1F",
    ]);
    expect(words("user.default?.catch(1_000.5e3)", "tsx")).toEqual([
      "property:default",
      "function:catch",
      "number:1_000.5e3",
    ]);
    expect(words("const map = new Map<string, Row[]>();", "tsx")).toEqual([
      "keyword:const",
      "keyword:new",
      "type:Map",
      "type:string",
      "type:Row",
    ]);
    expect(words("useState<string>(MAX_SIZE)", "tsx")).toEqual([
      "function:useState",
      "type:string",
    ]);
  });

  it("knows a key from a parameter and from a choice", () => {
    expect(words("({ type: a, default: b, c })", "tsx")).toEqual([
      "property:type",
      "property:default",
    ]);
    expect(words("switch (a) { default: b }", "tsx")).toEqual([
      "keyword:switch",
      "keyword:default",
    ]);
    expect(words("interface A { b?: string; c: number }", "tsx")).toEqual([
      "keyword:interface",
      "type:A",
      "property:b",
      "type:string",
      "property:c",
      "type:number",
    ]);
    expect(words("(a: string, b: number) => a ? b : c", "tsx")).toEqual([
      "type:string",
      "type:number",
    ]);
  });

  it("reads code again inside a string", () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: it is the code to read
    expect(pieces("`a ${b(`c ${1}`)} d` + 2", "tsx")).toEqual([
      "string:`a",
      "punctuation:${",
      "function:b",
      "punctuation:(",
      "string:`c",
      "punctuation:${",
      "number:1",
      "punctuation:}",
      "string:`",
      "punctuation:)}",
      "string:d`",
      "punctuation:+",
      "number:2",
    ]);
    // biome-ignore lint/suspicious/noTemplateCurlyInString: it is the code to read
    expect(words("`${{ a: 1 }.a} b`", "tsx")).toContain("string:b`");
  });

  it("knows a pattern from a division", () => {
    expect(words("a / b / c", "tsx")).toEqual([]);
    expect(words('return /[/"]\\/x/g.test(a)', "tsx")).toEqual([
      "keyword:return",
      'string:/[/"]\\/x/g',
      "function:test",
    ]);
    expect(words("(a + b) / 2 / `c`", "tsx")).toEqual(["number:2", "string:`c`"]);
  });

  it("divides after a value that ends in a sign", () => {
    expect(words("a! / 2; b++ / 3; c[0]! / 4 / d", "tsx")).toEqual([
      "number:2",
      "number:3",
      "number:0",
      "number:4",
    ]);
    expect(words("a = !/b/.test(c)", "tsx")).toEqual(["string:/b/", "function:test"]);
  });

  it("knows a type with types of its own from a call", () => {
    expect(words("let a: Promise<Array<string>> = b<Row>()", "tsx")).toEqual([
      "keyword:let",
      "type:Promise",
      "type:Array",
      "type:string",
      "function:b",
      "type:Row",
    ]);
  });

  it("reads an element that is given a type", () => {
    const code = "return <Select<Map<string, () => number>> a={b}>if</Select>;\nlet c";
    expect(words(code, "tsx")).toEqual([
      "keyword:return",
      "tag:Select",
      "type:Map",
      "type:string",
      "type:number",
      "property:a",
      "tag:Select",
      "keyword:let",
    ]);
  });

  it("reads elements, their text and the code in them", () => {
    expect(
      pieces(
        'return <Card.Root id="a" on={() => b()} {...c}>It\'s <b>{d}</b> if</Card.Root>;',
        "tsx",
      ),
    ).toEqual([
      "keyword:return",
      "punctuation:<",
      "tag:Card.Root",
      "property:id",
      "punctuation:=",
      'string:"a"',
      "property:on",
      "punctuation:={()",
      "punctuation:=>",
      "function:b",
      "punctuation:()}",
      "punctuation:{...",
      "punctuation:}>",
      "punctuation:<",
      "tag:b",
      "punctuation:>{",
      "punctuation:}</",
      "tag:b",
      "punctuation:>",
      "punctuation:</",
      "tag:Card.Root",
      "punctuation:>;",
    ]);
    expect(words("a ? <><Br /></> : <Hr/>;\nlet b", "tsx")).toEqual([
      "tag:Br",
      "tag:Hr",
      "keyword:let",
    ]);
  });

  it("doesn't take a type or a comparison for an element", () => {
    for (const code of [
      "const f = <T,>(a: T) => a; let b",
      "const f = <T extends A>(a: T) => a; let b",
      "const f = <T>(a: T) => a; let b",
      "const f = async <T,>(a: T) => a; let b",
      "if (a < b && c > d) e(); let b",
    ]) {
      const found = words(code, "tsx");
      expect(found.at(-1), code).toBe("keyword:let");
      expect(found.join(" "), code).not.toContain("tag:");
    }
  });

  it("ends an unfinished string with its line", () => {
    expect(words("a = 'b\nlet c", "tsx")).toEqual(["string:'b", "keyword:let"]);
  });
});

describe("the other languages", () => {
  it("JSON: keys, values and comments", () => {
    expect(words('{ "a": "b", "c" : [-1.5e3, true, null] } // d', "json")).toEqual([
      'property:"a"',
      'string:"b"',
      'property:"c"',
      "number:-1.5e3",
      "number:true",
      "number:null",
      "comment:// d",
    ]);
  });

  it("CSS: a selector with a colon isn't a declaration", () => {
    expect(words(".card a:hover { color: var(--ring); margin: -4px 1.5rem }", "css")).toEqual([
      "type:.card",
      "tag:a",
      "function::hover",
      "property:color",
      "function:var",
      "property:--ring",
      "property:margin",
      "number:-4px",
      "number:1.5rem",
    ]);
    expect(
      words("@media (min-width: 40rem) { a { &:focus { top: 0 !important } b: #fff } }", "css"),
    ).toEqual([
      "keyword:@media",
      "property:min-width",
      "number:40rem",
      "tag:a",
      "tag:&",
      "function::focus",
      "property:top",
      "number:0",
      "keyword:!important",
      "property:b",
      "number:#fff",
    ]);
  });

  it("CSS: a brace in a string or a comment opens nothing", () => {
    expect(words('a { content: "{"; top: 0 /* { */; left: 0 } b { top: 0 }', "css")).toEqual([
      "tag:a",
      "property:content",
      'string:"{"',
      "property:top",
      "number:0",
      "comment:/* { */",
      "property:left",
      "number:0",
      "tag:b",
      "property:top",
      "number:0",
    ]);
  });

  it("CSS: an address without quotes, and a step in per cent", () => {
    expect(
      words("a { background: url(data:image/png;base64,ab//c) top } 50% { top: 0 }", "css"),
    ).toEqual([
      "tag:a",
      "property:background",
      "string:url(data:image/png;base64,ab//c)",
      "number:50%",
      "property:top",
      "number:0",
    ]);
  });

  it("HTML: with the script and the style in it", () => {
    expect(
      words(
        '<!doctype html><a href="/b" hidden>if &amp; c</a><script type=module>let d = "</a>";</script><style>e{f:1px}</style><p>',
        "html",
      ),
    ).toEqual([
      "comment:<!doctype html>",
      "tag:a",
      "property:href",
      'string:"/b"',
      "property:hidden",
      "number:&amp;",
      "tag:a",
      "tag:script",
      "property:type",
      "string:module",
      "keyword:let",
      'string:"</a>"',
      "tag:script",
      "tag:style",
      "tag:e",
      "property:f",
      "number:1px",
      "tag:style",
      "tag:p",
    ]);
  });

  it("Bash: commands, flags, variables and texts of several lines", () => {
    expect(
      words(
        `$ npm install --save-dev glowyx-ui # it\nNAME="a $B $(date +%s)" && echo \${NAME}`,
        "bash",
      ),
    ).toEqual([
      "function:npm",
      "property:--save-dev",
      "comment:# it",
      "property:NAME",
      'string:"a',
      "property:$B",
      "string:",
      "function:date",
      'string:"',
      "function:echo",
      `property:\${NAME}`,
    ]);
    expect(words("cat <<'END' > a\nif it's $x\nEND\nif b; then c; fi", "bash")).toEqual([
      "function:cat",
      "string:<<'END'",
      "string:if it's $x",
      "string:END",
      "keyword:if",
      "function:b",
      "keyword:then",
      "function:c",
      "keyword:fi",
    ]);
  });

  it("Bash: a command after the variables it is given", () => {
    expect(words("PORT=3000 MODE=dev node a.js\nA=1\nexport B=c d", "bash")).toEqual([
      "property:PORT",
      "number:3000",
      "property:MODE",
      "function:node",
      "property:A",
      "number:1",
      "keyword:export",
      "property:B",
    ]);
  });

  it("Bash: a value is no command, whatever ends it", () => {
    expect(words("A=on; B=80;(C=x) D=a$E; F=a=b", "bash")).toEqual([
      "property:A",
      "property:B",
      "number:80",
      "property:C",
      "property:D",
      "property:$E",
      "property:F",
    ]);
  });

  it("Python: strings with code in them, and those over several lines", () => {
    expect(
      words(
        '@cache\ndef a(b: int) -> str:\n  """Say\n  it."""\n  return f"{b.c(1)} {{d}}"',
        "python",
      ),
    ).toEqual([
      "function:@cache",
      "keyword:def",
      "function:a",
      "type:int",
      "type:str",
      'string:"""Say',
      'string:it."""',
      "keyword:return",
      'string:f"',
      "function:c",
      "number:1",
      'string:{{d}}"',
    ]);
    expect(words("match = re.match(a)\nclass B(C): x = None", "python")).toEqual([
      "function:match",
      "keyword:class",
      "type:B",
      "type:C",
      "number:None",
    ]);
  });

  it("SQL: in capitals or not", () => {
    expect(words('select count(*) FROM "a" as b WHERE b.id = $1 -- c', "sql")).toEqual([
      "keyword:select",
      "function:count",
      "keyword:FROM",
      'property:"a"',
      "keyword:as",
      "keyword:WHERE",
      "property:id",
      "property:$1",
      "comment:-- c",
    ]);
    expect(words("a::text, :b", "sql")).toEqual(["type:text", "property::b"]);
    expect(words("'it''s' id UUID", "sql")).toEqual(["string:'it''s'", "type:UUID"]);
  });

  it("YAML: keys, values, and texts that stand further in", () => {
    expect(
      words(
        "on:\n  - push: [main, 1.5]\n    url: http://a.b/c#d e # f\nrun: |\n  if a: b\n\n  c\nnext: { a: yes }",
        "yaml",
      ),
    ).toEqual([
      "property:on",
      "property:push",
      "string:main",
      "number:1.5",
      "property:url",
      "string:http://a.b/c#d e",
      "comment:# f",
      "property:run",
      "string:if a: b",
      "string:c",
      "property:next",
      "property:a",
      "number:yes",
    ]);
  });

  it("Markdown: with the code in its fences", () => {
    expect(
      words(
        "---\na: 1\n---\n# Title\nSome **bold** `code` and [a link](/b).\n```ts\nlet c;\n```\nsnake_case_name",
        "md",
      ),
    ).toEqual([
      "property:a",
      "number:1",
      "keyword:# Title",
      "type:**bold**",
      "string:`code`",
      "function:a link",
      "string:/b",
      "keyword:let",
    ]);
  });

  it("Markdown: a longer fence holds a shorter one", () => {
    expect(words("````md\n```ts\nlet a\n```\n````\n~~~js\nlet b\n```\n~~~\n# c", "md")).toEqual([
      "string:```ts",
      "string:let a",
      "string:```",
      "keyword:let",
      "string:```",
      "keyword:# c",
    ]);
  });

  it("a diff: each line as a whole", () => {
    expect(
      highlightCode("--- a/b\n+++ b/b\n@@ -1 +1 @@\n-- old\n+new\n same", "diff").map(
        ([first]) => first?.kind,
      ),
    ).toEqual(["comment", "comment", "keyword", "deleted", "inserted", "plain"]);
  });
});

describe("codeTokenClasses", () => {
  const tokens = (selector: RegExp) =>
    Object.fromEntries(
      [...(selector.exec(defaultThemeCss)?.[1] ?? "").matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map(
        ([, name, value]) => [name, value],
      ),
    ) as Record<string, string>;
  const modes = {
    light: tokens(/:root\s*\{([^}]*)\}/),
    dark: tokens(/\s\.dark\s*\{([^}]*)\}/),
  };

  /** The colour that a class falls back to: a token, or a token mixed with the text's colour. */
  function fallback(className: string, of: Record<string, string>): Color {
    const [, name = "", share = "100"] =
      /,(?:color-mix\(in_oklab,)?--theme\(--color-([\w-]+)\)(?:_(\d+)%)?/.exec(className) ?? [];
    const [colour, text] = [parse(of[name] ?? ""), parse(of.foreground ?? "")];
    if (!colour || !text) throw new Error(`No colour in ${className}`);
    return interpolate([text, colour], "oklab")(Number(share) / 100);
  }

  for (const [mode, of] of Object.entries(modes)) {
    it(`reads at 4.5:1 on the page, a card and a muted surface in ${mode} mode`, () => {
      for (const [kind, className] of Object.entries(codeTokenClasses)) {
        if (kind === "plain") continue;
        for (const surface of ["background", "card", "muted"]) {
          const contrast = wcagContrast(fallback(className, of), parse(of[surface] ?? "") as Color);
          expect(contrast, `${kind} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }

  it("has a variable of its own for every kind but plain text", () => {
    for (const [kind, className] of Object.entries(codeTokenClasses) as [CodeTokenKind, string][]) {
      if (kind === "plain") expect(className).toBe("");
      else expect(className).toMatch(new RegExp(`^glowyx text-\\[color:var\\(--code-${kind},`));
    }
  });
});
