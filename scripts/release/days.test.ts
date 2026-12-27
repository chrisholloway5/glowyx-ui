import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DAYS, withDay } from "./days.ts";

const read = (path: string) => readFileSync(join(import.meta.dirname, "..", "..", path), "utf8");

describe("the days of the versions", () => {
  it("get the day on which a version is made, and keep one that is there", () => {
    const today = new Date("2027-03-01T23:30:00Z");
    const text = withDay('{ "0.1.0": "2026-12-24" }', "0.2.0", today);
    expect(JSON.parse(text)).toEqual({ "0.1.0": "2026-12-24", "0.2.0": "2027-03-01" });
    expect(withDay(text, "0.2.0", new Date("2028-01-01"))).toBe(text);
  });

  it("are there for every version in the changelog", () => {
    const days = JSON.parse(read(DAYS)) as Record<string, string>;
    const versions = [...read("packages/ui/CHANGELOG.md").matchAll(/^## (\S+)$/gm)].map(
      ([, version = ""]) => version,
    );
    expect(versions.length).toBeGreaterThan(3);
    // `npm run release:version` writes it. Without a day the version has no place on the site.
    expect(versions.filter((version) => !/^\d{4}-\d\d-\d\d$/.test(days[version] ?? ""))).toEqual(
      [],
    );
  });
});
