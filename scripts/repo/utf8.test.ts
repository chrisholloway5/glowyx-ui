import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, expect, it } from "vitest";

const repo = join(import.meta.dirname, "..", "..");
const textExtensions = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".cjs",
  ".json",
  ".md",
  ".mdx",
  ".css",
  ".yml",
  ".yaml",
  ".html",
  ".txt",
  ".svg",
]);

describe("repo text files", () => {
  it("every tracked text file is valid UTF-8", () => {
    const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: repo, encoding: "utf8" })
      .split("\0")
      .filter((path) => textExtensions.has(extname(path)));
    const decoder = new TextDecoder("utf-8", { fatal: true });
    const invalid = tracked.filter((path) => {
      try {
        decoder.decode(readFileSync(join(repo, path)));
        return false;
      } catch {
        return true;
      }
    });
    expect(invalid).toEqual([]);
    // It reads every file, which can take longer than a test may on a busy machine.
  }, 60_000);
});
