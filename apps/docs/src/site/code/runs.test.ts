import { describe, expect, it } from "vitest";
import { colorCode, langOf } from "./color";
import { htmlOf, pack, type Runs, textOf, unpack } from "./runs";

const code = `"use client";

// A comment with "quotes" & <signs>
export const count = 12;

export function Hello() {
  return <p className="big">{count > 3 ? "Grüße 👋" : null}</p>;
}`;

describe("coloured code", () => {
  it("is the same code, without the empty lines at its end", async () => {
    expect(textOf(await colorCode(`${code}\n\n`, "tsx"))).toBe(code);
  });

  it("has an ink for each sort of token, and spaces in none of their own", async () => {
    const runs = await colorCode(code, "tsx");
    const inkOf = (part: string) => runs.find(([, text]) => text.includes(part))?.[0];
    expect(inkOf("export const")).toBe("k");
    expect(inkOf("// A comment")).toBe("m");
    expect(inkOf("12")).toBe("c");
    expect(inkOf("Grüße")).toBe("s");
    expect(inkOf("Hello")).toBe("f");
    expect(runs.filter(([, text]) => !text.trim())).toEqual([]);
  });

  it("comes out of its file as it went in", async () => {
    const runs = await colorCode(code, "tsx");
    expect(unpack(JSON.parse(JSON.stringify(pack(runs))))).toEqual(runs);
    expect(unpack(pack([]))).toEqual([]);
  });

  it("is safe as HTML, and plain text has no tag", () => {
    const runs: Runs = [
      ["k", "const "],
      ["f", "a = b && c < "],
      ["s", '"</pre><script>"'],
    ];
    expect(htmlOf(runs)).toBe(
      '<span class="k">const </span>a = b &amp;&amp; c &lt; <span class="s">"&lt;/pre&gt;&lt;script&gt;"</span>',
    );
  });

  it("knows a language by the file's ending", () => {
    expect(langOf("components/ui/button.tsx")).toBe("tsx");
    expect(langOf("a.data.ts")).toBe("ts");
    expect(langOf("photo.jpg")).toBeUndefined();
  });
});
