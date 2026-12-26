import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const repo = join(import.meta.dirname, "..", "..");
const here = "https://github.com/chrisholloway5/glowyx-ui";

/** The badges of a page: pictures from elsewhere that are links. */
const badgesOf = (page: string) =>
  [
    ...readFileSync(join(repo, page), "utf8").matchAll(
      /\[!\[([^\]]*)\]\((https:[^)\s]+)\)\]\(([^)\s]+)\)/g,
    ),
  ].map(([, words = "", picture = "", link = ""]) => ({ words, picture, link }));

describe.each(["README.md", "packages/ui/README.md"])("the badges of %s", (page) => {
  const badges = badgesOf(page);

  it("say in words what they show, each its own", () => {
    expect(badges.length).toBeGreaterThan(10);
    const words = badges.map((badge) => badge.words);
    expect(words).not.toContain("");
    expect(new Set(words).size).toBe(words.length);
  });

  it("show workflows that exist, and lead to them", () => {
    const shown = badges.filter(({ picture }) => picture.startsWith(here));
    expect(shown).not.toEqual([]);
    for (const { picture, link } of shown) {
      const name = picture.slice(`${here}/actions/workflows/`.length, -"/badge.svg".length);
      expect(existsSync(join(repo, ".github", "workflows", name)), name).toBe(true);
      expect(link).toBe(`${here}/actions/workflows/${name}`);
    }
  });

  it("lead to files that exist", () => {
    const inside = badges.map(({ link }) => link).filter((link) => !/^(https:|#)/.test(link));
    // npm shows the package's page too, where a path inside the repository leads nowhere.
    if (page !== "README.md") expect(inside).toEqual([]);
    for (const link of inside) expect(existsSync(join(repo, link)), link).toBe(true);
  });
});
