import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSync } from "vite";
import { expect, it } from "vitest";

const repo = join(import.meta.dirname, "../..");

/** What an app that compiles for ES2017, as a new Next.js app does, refuses in regular expressions. */
function tooNew(path: string, code: string): string[] {
  const found: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node !== "object" || node === null) return;
    const { regex } = node as { regex?: { pattern: string; flags: string } };
    if (regex && (/[dsv]/.test(regex.flags) || /\(\?<(?![=!])/.test(regex.pattern))) {
      found.push(`/${regex.pattern}/${regex.flags}`);
    }
    for (const part of Object.values(node)) walk(part);
  };
  walk(parseSync(path, code).program);
  return found;
}

it("finds the flags d, s and v, and groups with a name", () => {
  const code = "f([/./su, 1]); const a = /b/s; x.replace(/(?<year>[/s]+)/g, ''); /c/d; /e/v;";
  expect(tooNew("a.ts", code)).toEqual(["/./su", "/b/s", "/(?<year>[/s]+)/g", "/c/d", "/e/v"]);
  // Division, an address and a closing tag have slashes too.
  const fine = "a / b / s; /[\\s\\S]/u; '/of/s'; /(?<!a)b/giu; <a>{n}/{m}</a>;";
  expect(tooNew("a.tsx", fine)).toEqual([]);
});

it("copies no regular expression that an app for ES2017 refuses", () => {
  // `[\s\S]` stands for any letter there, as `.` does with the flag s.
  const files = globSync("{packages/ui/src,apps/docs/src/blocks}/**/*.{ts,tsx}", { cwd: repo });
  const found = files
    .filter((file) => !/\.test\.tsx?$/.test(file))
    .flatMap((file) => {
      const code = readFileSync(join(repo, file), "utf8");
      // Reading each file as code takes long, and few have anything like it.
      if (!/\/[a-z]*[dsv][a-z]*\b|\(\?<(?![=!])/.test(code.replaceAll(/^import .*$/gm, "")))
        return [];
      return tooNew(file, code).map((regex) => `${file.replaceAll("\\", "/")}: ${regex}`);
    });
  expect(files.length).toBeGreaterThan(500);
  expect(found).toEqual([]);
}, 60_000);
