import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, it } from "vitest";
import type { Runs } from "../../../apps/docs/src/site/code/runs.ts";
import { repo } from "../../items/load.ts";
import { inkTsx } from "./ink.ts";

const inks: Readonly<Record<string, string>> = {
  keyword: "k",
  string: "s",
  "string-expression": "s",
  constant: "c",
  punctuation: "p",
  comment: "m",
};
const letters = (runs: Runs) =>
  runs.flatMap(([ink, text]) =>
    Array.from(text, (char) => (/\s/.test(char) ? char : `${ink}${char}`)),
  );

it("colours code as the highlighter does, but for a word here and there", async () => {
  // shiki belongs to the docs. Its types would make the scripts depend on it.
  const { resolve } = createRequire(join(repo, "apps", "docs", "package.json"));
  const { createCssVariablesTheme, createHighlighter, createJavaScriptRegexEngine } = await import(
    pathToFileURL(resolve("shiki")).href
  );
  const highlighter = await createHighlighter({
    themes: [createCssVariablesTheme({ name: "glowyx" })],
    langs: ["tsx"],
    engine: createJavaScriptRegexEngine(),
  });
  const folder = join(repo, "apps", "docs", "src", "examples");
  const files = readdirSync(folder).filter((_, index) => index % 23 === 0);
  expect(files.length).toBeGreaterThan(10);
  let all = 0;
  let other = 0;
  for (const file of files) {
    const code = readFileSync(join(folder, file), "utf8").replaceAll("\r\n", "\n");
    const { tokens } = highlighter.codeToTokens(code, { lang: "tsx", theme: "glowyx" });
    const wanted: [string, string][] = tokens.flatMap(
      (line: { color?: string; content: string }[]) => [
        ...line.map(({ color = "", content }) => [
          inks[/token-([\w-]+)\)$/.exec(color)?.[1] ?? ""] ?? "f",
          content,
        ]),
        ["f", "\n"],
      ],
    );
    const theirs = letters(wanted as unknown as Runs);
    const ours = letters(inkTsx(code));
    expect(ours.length, file).toBe(theirs.length - 1);
    all += ours.length;
    other += ours.filter((letter, index) => letter !== theirs[index]).length;
  }
  expect(other / all).toBeLessThan(0.01);
});
