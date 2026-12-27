import { type Color, interpolate, parse, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { quickest } from "../../test/quickest.js";
import { themes } from "../../test/themes.js";
import {
  type AnsiColor,
  type AnsiLook,
  type AnsiState,
  ansiClasses,
  ansiStyle,
  parseAnsi,
} from "./parse-ansi.js";

const E = "\u001b";
const words = (text: string, state?: AnsiState) =>
  parseAnsi(text, state).lines.map((line) => line.map((span) => span.text).join(""));
/** The pieces of the first line. */
const first = (text: string) => parseAnsi(text).lines[0] ?? [];
/** What a text looks like after a code. */
const after = (...codes: string[]): AnsiLook => {
  const { text: _, ...look } = first(`${codes.map((code) => `${E}[${code}m`).join("")}x`)[0] ?? {
    text: "",
  };
  return look;
};

/** Reads a text in parts as output arrives, and keeps what a page would show. */
function inParts(parts: readonly string[]) {
  const shown: ReturnType<typeof parseAnsi>["lines"] = [[]];
  let state: AnsiState | undefined;
  for (const part of parts) {
    const read = parseAnsi(part, state);
    shown.splice(-1, 1, ...read.lines);
    state = read.state;
  }
  return { shown, state };
}

describe("parseAnsi", () => {
  it("gives the lines of a text, and none of the pieces of an empty one", () => {
    expect(parseAnsi("one\n\ntwo\r\nthree").lines).toEqual([
      [{ text: "one" }],
      [],
      [{ text: "two" }],
      [{ text: "three" }],
    ]);
    expect(parseAnsi("").lines).toEqual([[]]);
  });

  it("reads colours and ends each look at the reset", () => {
    expect(first(`a ${E}[1;31mred${E}[0m b ${E}[42mok${E}[m c`)).toEqual([
      { text: "a " },
      { text: "red", bold: true, color: "red" },
      { text: " b " },
      { text: "ok", background: "green" },
      { text: " c" },
    ]);
  });

  it("carries a look over the end of a line, and joins pieces that look the same", () => {
    expect(parseAnsi(`${E}[33ma${E}[33mb\nc`).lines).toEqual([
      [{ text: "ab", color: "yellow" }],
      [{ text: "c", color: "yellow" }],
    ]);
  });

  it("knows every look, and what ends it", () => {
    expect(after("1", "2", "3", "4", "7", "9")).toEqual({
      bold: true,
      dim: true,
      italic: true,
      underline: true,
      inverse: true,
      strike: true,
    });
    expect(after("1;2;3;4;7;9;31;41", "22;23;24;27;29;39;49")).toEqual({});
    expect(after("4:3")).toEqual({ underline: true });
    expect(after("4", "4:0")).toEqual({});
    expect(after("91;104")).toEqual({ color: "bright-red", background: "bright-blue" });
  });

  it("reads the 256 colours and the full ones, with semicolons and with colons", () => {
    expect(after("38;5;9")).toEqual({ color: "bright-red" });
    expect(after("38;5;208")).toEqual({ color: "#ff8700" });
    expect(after("48;5;16")).toEqual({ background: "#000000" });
    expect(after("48;5;255")).toEqual({ background: "#eeeeee" });
    expect(after("38;2;255;135;0;1")).toEqual({ color: "#ff8700", bold: true });
    expect(after("38:2:255:135:0;1")).toEqual({ color: "#ff8700", bold: true });
    expect(after("38:2::255:135:0")).toEqual({ color: "#ff8700" });
    // The colour of a line under the text isn't drawn, and its numbers aren't taken for looks.
    expect(after("58;5;1;3")).toEqual({ italic: true });
  });

  it("leaves a look as it was for a number it doesn't know or that is out of range", () => {
    for (const code of ["38;5;256", "38;2;1;2;999", "38;2;1", "38", "38;5", "77", "50", "98;108"])
      expect(after("32", code), code).toEqual({ color: "green" });
    // Settings of a terminal that end in the same letter.
    expect(after("32", ">4;1", "?1")).toEqual({ color: "green" });
  });

  it("shows text that a terminal would hide, since a reader would miss that it is there", () => {
    expect(first(`${E}[8msecret${E}[28m`)).toEqual([{ text: "secret" }]);
  });

  it("writes over a line after a carriage return and a backspace", () => {
    let bar = "";
    for (let step = 1; step <= 400; step++) bar += `\r${E}[32m${step}${E}[0m of 400`;
    const { lines } = parseAnsi(`${bar}\ndone`);
    expect(lines).toEqual([
      [{ text: "400", color: "green" }, { text: " of 400" }],
      [{ text: "done" }],
    ]);
    expect(words("abc\rX")).toEqual(["Xbc"]);
    expect(words("abc\b\bX")).toEqual(["aXc"]);
    expect(words("\b\bX")).toEqual(["X"]);
  });

  it("clears a line where the program asks for it", () => {
    expect(words(`loading\r${E}[Kok`)).toEqual(["ok"]);
    expect(words(`loading${E}[2Kok`)).toEqual(["ok"]);
    expect(words(`loading${E}[5G${E}[0K!`)).toEqual(["load!"]);
    expect(words(`ab${E}[99999999G!`)).toEqual(["ab!"]);
    // "Up to here", at the end of what is there.
    expect(words(`loading, 90%${E}[1K\rok`)).toEqual(["ok"]);
  });

  it("leaves no trace of codes that move the cursor, set a title or draw a picture", () => {
    for (const code of [
      ...["[2J", "[H", "[10;20H", "[3A", "[?25l", "[?1049h", "[6n", "[1 q", "[!p"],
      ...["]0;a title\u0007", `]2;a title${E}\\`, "]52;c;aGk=\u0007", `P1$r0m${E}\\`, "_x\u009c"],
      ...["(B", ")0", "7", "8", "=", ">", "c", "M", "#8", " F"],
    ])
      expect(words(`a${E}${code}b`), code).toEqual(["ab"]);
    expect(words("a\u009b31mb")).toEqual(["ab"]);
    // The signs of old terminals that stand for ESC and the next one.
    for (const code of [
      "\u009d0;a title\u009c",
      "\u0090q#1~\u009c",
      "\u0098x\u009c",
      "\u009fx\u0007",
    ])
      expect(words(`a${code}b`), JSON.stringify(code)).toEqual(["ab"]);
  });

  it("drops signs that can't be seen or that turn the order of the text round", () => {
    expect(words("a\u0000\u0007\u000b\u007f\u0085b")).toEqual(["ab"]);
    expect(words("a\u202egnp.\u202c\u2066b\u2069")).toEqual(["agnp.b"]);
    expect(words("a\tb")).toEqual(["a\tb"]);
    expect(words("שלום é 👩‍💻")).toEqual(["שלום é 👩‍💻"]);
  });

  it("keeps what a web page would take for a tag as text", () => {
    expect(first('<img src=x onerror="alert(1)">')).toEqual([
      { text: '<img src=x onerror="alert(1)">' },
    ]);
  });

  describe("links", () => {
    const link = (address: string) => `${E}]8;id=1;${address}${E}\\here${E}]8;;${E}\\ on`;

    it("reads one that leads to http or https", () => {
      expect(first(link("https://example.com/a;b?c=1"))).toEqual([
        { text: "here", href: "https://example.com/a;b?c=1" },
        { text: " on" },
      ]);
    });

    it("reads one that an old terminal's sign opens, as carefully", () => {
      expect(first("\u009d8;;https://a.b/\u009chere")).toEqual([
        { text: "here", href: "https://a.b/" },
      ]);
      expect(first("\u009d8;;javascript:alert(1)\u009chere")).toEqual([{ text: "here" }]);
    });

    it("gives the text alone of any other", () => {
      for (const address of [
        ...["javascript:alert(1)", "JaVaScRiPt:alert(1)", " javascript:alert(1)", "java\tscript:x"],
        ...["data:text/html,<script>1</script>", "file:///etc/passwd", "vbscript:x", "/a"],
        ...["ssh://a", `https://example.com/${"a".repeat(5000)}`],
      ]) {
        expect(first(link(address)), address.slice(0, 40)).toEqual([{ text: "here on" }]);
      }
    });

    it("lasts until it is closed, also over a reset", () => {
      expect(
        first(`${E}]8;;https://example.com\u0007${E}[31ma${E}[0mb${E}]8;;\u0007c`),
      ).toMatchObject([
        { text: "a", color: "red", href: expect.stringContaining("example.com") },
        { text: "b", href: expect.stringContaining("example.com") },
        { text: "c" },
      ]);
    });
  });

  describe("in parts", () => {
    const text = [
      `${E}[1;38;2;255;135;0mwarn${E}[0m 1 of 3\r${E}[Kdone 👍`,
      `${E}]8;;https://example.com/a${E}\\link${E}]8;;${E}\\ ${E}(Bend`,
      "",
      `${E}]0;title\u0007last`,
    ].join("\r\n");

    // The engine of Node 24 reads past the end of a cut text, but only once it has made the code fast.
    it("reads half a sign at the end of a part as a half, also after thousands of parts", () => {
      const half = text.indexOf("👍") + 1;
      const wrong = Array.from({ length: 5000 }, () => parseAnsi(text.slice(0, half))).findIndex(
        ({ state }) => state.rest !== "👍"[0],
      );
      expect(wrong).toBe(-1);
    });

    it("gives the same, wherever the text is cut in two", () => {
      const whole = parseAnsi(text);
      for (let at = 0; at <= text.length; at++) {
        const { shown, state } = inParts([text.slice(0, at), text.slice(at)]);
        expect(shown, `cut at ${at}`).toEqual(whole.lines);
        expect(state, `cut at ${at}`).toEqual(whole.state);
      }
      expect(inParts([...text].flatMap((sign) => sign.split(""))).shown).toEqual(whole.lines);
    });

    it("never changes the state that it was given", () => {
      const { state } = parseAnsi(`${E}[31mabc\r${E}[`);
      const before = structuredClone(state);
      const once = parseAnsi("32mX\nnext", state);
      expect(parseAnsi("32mX\nnext", state)).toEqual(once);
      expect(state).toEqual(before);
      // It is plain data, so it can be sent from a server to the page.
      expect(parseAnsi("32mX\nnext", JSON.parse(JSON.stringify(state)))).toEqual(once);
    });

    it("doesn't show a code that never ends, and doesn't gather it either", () => {
      const parts = [`a${E}Pq`, ...Array.from({ length: 50 }, () => "#1~".repeat(1000))];
      const { shown, state } = inParts(parts);
      expect(shown).toEqual([[{ text: "a" }]]);
      expect(state?.rest.length).toBeLessThan(5000);
      expect(words(`${E}\\b`, state)).toEqual(["ab"]);
      // A new line breaks it off, so the rest of the output isn't lost.
      expect(words(`${E}]0;cut off\nnext`)).toEqual(["", "next"]);
      expect(words(`${E}[31\nnext`)).toEqual(["", "next"]);
    });
  });

  it("takes any text without an error and gives none of its codes back", () => {
    let seed = 20_261_226;
    const next = (below: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % below;
    };
    const drawn = [
      ...[E, E, `${E}[`, `${E}]`, `${E}]8;;`, `${E}P`, `${E}\\`, "\u009b", "\u0007", "m", ";", ":"],
      ...[
        "38",
        "5",
        "2",
        "0",
        "31",
        "\r",
        "\n",
        "\b",
        "K",
        "G",
        "?",
        " ",
        "a",
        "https://a.b",
        "👍",
      ],
      ...["\ud83d", "\udc4d", "\u202e", "\u0000"],
    ];
    for (let round = 0; round < 2000; round++) {
      const parts = Array.from({ length: next(30) }, () => drawn[next(drawn.length)] ?? "");
      const { lines } = parseAnsi(parts.join(""));
      expect(inParts(parts).shown).toEqual(lines);
      for (const { text } of lines.flat()) {
        expect(text).not.toBe("");
        // biome-ignore lint/suspicious/noControlCharactersInRegex: these are what must be gone
        expect(text).not.toMatch(/[\u0000-\u0008\u000a-\u001f\u007f-\u009f\u202a-\u202e]/);
      }
    }
  });

  it("stays quick for text that was made to be slow", () => {
    for (const piece of [
      ...[" ", "\r", "\b", ";", ":", E, `${E}[`, `${E}]`, `${E}]8;;`, `${E}P`, `${E}(`, `${E} `],
      ...[
        `${E}[38;5;`,
        `${E}[1m`,
        `a\r${E}[K`,
        `a${E}[1K`,
        `a${E}[9G`,
        `${E}]8;;https://a.b\u0007x`,
        "\u009b",
      ],
    ]) {
      const text = piece.repeat(20_000);
      const time = quickest(500, () => {
        parseAnsi(text);
        parseAnsi(`${E}[${text}m`);
        parseAnsi(`${E}]${text}`);
      });
      // 110 ms alone for the slowest, which are 60,000 links.
      expect(time, JSON.stringify(piece)).toBeLessThan(500);
    }
  });
});

describe("ansiStyle", () => {
  const colors = Object.keys(ansiClasses) as (keyof typeof ansiClasses)[];
  const own: AnsiColor[] = ["#000000", "#ffffff", "#ffff00", "#0000ff", "#00ff00", "#ff8700"];

  /** The colour that a class draws in a theme, with what the style gives its variable. */
  function drawn(look: AnsiLook, part: "text" | "bg", of: Record<string, string>) {
    const { className, style } = ansiStyle(look);
    const at = className.split(" ").find((one) => one.startsWith(`${part}-`));
    if (!at) return undefined;
    const mixed = /\[color-mix\(in_oklab,(.+)_(\d+)%,--theme\(--color-([\w-]+)\)\)\]/.exec(at);
    const token = (name: string) => parse(of[name] ?? "") as Color;
    if (!mixed) return token(at.slice(part.length + 1));
    const [, colour = "", share, base = ""] = mixed;
    const variable = /var\((.+)\)/.exec(colour)?.[1];
    const front = parse(variable ? (style?.[variable] ?? "") : colour.replaceAll("_", " "));
    if (!front) throw new Error(`No colour in ${at}`);
    return interpolate([token(base), front], "oklab")(Number(share) / 100);
  }

  it("can be read at 4.5:1 on every surface, in every theme and both modes", () => {
    for (const { name, ...modes } of themes) {
      for (const [mode, of] of Object.entries(modes)) {
        const surfaces = ["background", "card", "popover", "muted"].map((one) =>
          parse(of[one] ?? ""),
        );
        for (const color of [...colors, ...own]) {
          const text = drawn({ color }, "text", of) as Color;
          for (const surface of surfaces)
            expect(
              wcagContrast(text, surface as Color),
              `${color} in ${name}, ${mode}`,
            ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it("can be read at 4.5:1 on every colour behind it, also when both change places", () => {
    for (const { name, ...modes } of themes) {
      for (const [mode, of] of Object.entries(modes)) {
        for (const background of [...colors, ...own]) {
          for (const color of [undefined, ...colors, ...own]) {
            for (const inverse of [undefined, true] as const) {
              const look = { color, background, inverse };
              const text = drawn(look, "text", of) ?? parse(of.foreground ?? "");
              const behind = drawn(look, "bg", of) ?? parse(of.background ?? "");
              expect(
                wcagContrast(text as Color, behind as Color),
                `${color} on ${background} in ${name}, ${mode}`,
              ).toBeGreaterThanOrEqual(4.5);
            }
          }
        }
      }
    }
  });

  it("draws bold, italic and lines, and both lines at once", () => {
    expect(ansiStyle({})).toEqual({ className: "" });
    expect(ansiStyle({ bold: true, italic: true, underline: true })).toEqual({
      className: "font-semibold italic underline",
    });
    expect(ansiStyle({ strike: true }).className).toBe("line-through");
    expect(ansiStyle({ strike: true, underline: true }).className).toBe(
      "[text-decoration-line:underline_line-through]",
    );
    expect(ansiStyle({ dim: true }).className).toBe("text-muted-foreground");
    expect(ansiStyle({ dim: true, color: "red" })).toEqual(ansiStyle({ color: "red" }));
  });

  it("lets text without colours and what is behind it change places", () => {
    expect(ansiStyle({ inverse: true }).className).toMatch(/^text-background bg-foreground /);
  });

  it("writes nothing into the style but numbers, whatever the colour says", () => {
    for (const color of ["#ff8700", "#zzzzzz", "#", "red;}", "constructor", "url(//a.b)"]) {
      const { style = {} } = ansiStyle({ color: color as AnsiColor });
      for (const value of Object.values(style)) expect(value).toMatch(/^oklch\([\d. ]+\)$/);
    }
  });
});
