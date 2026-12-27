import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type DrawingSource, drawing, iconsFolder } from "./drawing.ts";
import {
  type Badges,
  type Family,
  familyIds,
  fileOf,
  membersOf,
  readBadges,
  readFamily,
  writeFamily,
} from "./family.ts";

const badges: Badges = {
  plus: { part: "badge-plus", title: "with plus", tags: ["add {}", "new {}"], shows: "adding" },
  left: {
    part: "badge-arrow-left",
    title: "with arrow left",
    tags: ["previous {}", "{} back"],
    shows: "the one before",
    mirror: true,
  },
};
const family: Family = {
  id: "file",
  title: "File",
  category: "files",
  names: ["document", "page"],
  shapes: [{ part: "file" }],
  badges: ["plus", "left"],
};

describe("membersOf", () => {
  it("puts each badge on the thing, with a name and tags of both", () => {
    expect(membersOf(family, badges)).toEqual([
      {
        id: "file-plus",
        title: "File with plus",
        category: "files",
        tags: ["add document", "new document", "add page", "new page"],
        shapes: [{ part: "file" }, { part: "badge-plus" }],
      },
      expect.objectContaining({ id: "file-left", mirror: true }),
    ]);
  });

  it("puts a badge on a thing that has room for it", () => {
    const [plus] = membersOf({ ...family, inside: [12, 9.75] }, badges);
    expect(plus?.shapes[1]).toEqual({ part: "badge-plus", inside: true, move: [-6.75, -9] });
    const [larger] = membersOf({ ...family, inside: [12, 12, 1.25] }, badges);
    expect(larger?.shapes[1]).toMatchObject({ scale: 1.25, move: [-6.75, -6.75] });
  });

  it("turns round in right-to-left text, but not with a sign that would read backwards", () => {
    const dollar = { ...badges.plus, part: "badge-dollar", reads: true } as Badges[string];
    const cart: Family = { ...family, mirror: true, badges: ["plus", "dollar"] };
    const [plus, price] = membersOf(cart, { ...badges, dollar });
    expect(plus).toHaveProperty("mirror", true);
    expect(price).not.toHaveProperty("mirror");
  });

  it("puts a badge at the top right of a thing that has its room there", () => {
    const badge = { move: [0, -13.5], clear: { rect: [13.5, 12, 12, 12, 3.75] } };
    const slash = { slash: { ...badges.plus, part: "slash" } } as unknown as Badges;
    const all = { ...badges, ...slash };
    const [plus, off] = membersOf({ ...family, badges: ["plus", "slash"], corner: "top" }, all);
    expect(plus?.shapes[1]).toEqual({ part: "badge-plus", ...badge });
    expect(off?.shapes[1]).toEqual({ part: "slash" });
  });

  it("puts a badge into an empty place of a thing, without a gap that would cut it", () => {
    const [plus] = membersOf({ ...family, at: [12, 15.75] }, badges);
    expect(plus?.shapes[1]).toEqual({ part: "badge-plus", clear: 0, move: [-6.75, -3] });
  });

  it("takes what is different for one badge", () => {
    const own = { plus: { title: "New file" } };
    expect(membersOf({ ...family, own }, badges)[0]).toMatchObject({
      title: "New file",
      tags: ["add document", "new document", "add page", "new page"],
    });
  });

  it("stops at a badge that nobody knows", () => {
    expect(() => membersOf({ ...family, badges: ["hat"] }, badges)).toThrow('no badge "hat"');
  });
});

describe("writeFamily", () => {
  let to = "";
  beforeEach(() => {
    to = mkdtempSync(join(tmpdir(), "glowyx-family-"));
  });
  afterEach(() => rmSync(to, { recursive: true }));
  const read = (id: string) => readFileSync(join(to, `${id}.json`), "utf8");
  const members = membersOf(family, badges);

  it("writes what is missing, and nothing the second time", () => {
    expect(writeFamily(members, [], { to }).written).toEqual(["file-plus", "file-left"]);
    expect(JSON.parse(read("file-plus"))).toEqual(members[0]);
    expect(writeFamily(members, [], { to })).toEqual({ written: [], renewed: [], kept: [] });
  });

  it("leaves a file alone that somebody has changed", () => {
    writeFamily(members, [], { to });
    const changed = read("file-plus").replace("File with plus", "Fresh file");
    writeFileSync(join(to, "file-plus.json"), changed);
    const next = membersOf({ ...family, title: "Sheet" }, badges);
    expect(writeFamily(next, members, { to })).toEqual({
      written: [],
      renewed: ["file-left"],
      kept: ["file-plus"],
    });
    expect(read("file-plus")).toBe(changed);
    expect(read("file-left")).toContain("Sheet with arrow left");
  });

  it("doesn't touch a file when it can't tell who wrote it", () => {
    writeFamily(members, [], { to });
    const next = membersOf({ ...family, title: "Sheet" }, badges);
    expect(writeFamily(next, [], { to }).kept).toEqual(["file-plus", "file-left"]);
  });

  it("writes nothing when it is only asked", () => {
    expect(writeFamily(members, [], { to, dry: true }).written).toHaveLength(2);
    expect(writeFamily(members, [], { to, dry: true }).written).toHaveLength(2);
  });
});

it("writes files as the formatter leaves them", () => {
  const long = { id: "x", tags: ["a".repeat(60), "b".repeat(60)], shapes: [{ part: "file" }] };
  expect(fileOf(long as never)).toBe(
    `{\n  "id": "x",\n  "tags": [\n    "${"a".repeat(60)}",\n    "${"b".repeat(60)}"\n  ],\n  "shapes": [{ "part": "file" }]\n}\n`,
  );
  // A line may be 100 characters long, and the comma counts.
  const full = { tags: ["a".repeat(86)] };
  const line = `  "tags": ["${"a".repeat(86)}"]`;
  expect(line).toHaveLength(100);
  expect(fileOf(full as never)).toBe(`{\n${line}\n}\n`);
  expect(fileOf({ ...full, id: "x" } as never)).toContain(`"tags": [\n    "a`);
});

it("has tables that make good drawings", () => {
  const all = readBadges();
  const seen = new Set<string>();
  for (const id of familyIds()) {
    const own = readFamily(id);
    expect(own.id).toBe(id);
    for (const member of membersOf(own, all)) {
      expect(seen.has(member.id), member.id).toBe(false);
      seen.add(member.id);
      expect(drawing(member, member.id).problems, member.id).toEqual([]);
    }
  }
});

describe("the things of the families", () => {
  const spelled = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ");

  it("are found by the names their badges are found by", () => {
    const missing = familyIds().flatMap((id) => {
      const { names } = readFamily(id);
      const path = join(iconsFolder, `${id}.json`);
      if (!existsSync(path)) return [];
      const { title, tags } = JSON.parse(readFileSync(path, "utf8")) as DrawingSource;
      const known = new Set([id, title, ...tags].map(spelled));
      return names.filter((name) => !known.has(spelled(name))).map((name) => `${id}: ${name}`);
    });
    expect(missing).toEqual([]);
  });

  it("stand in the category of their badges", () => {
    const elsewhere = familyIds().flatMap((id) => {
      const { category } = readFamily(id);
      const path = join(iconsFolder, `${id}.json`);
      if (!existsSync(path)) return [];
      const own = (JSON.parse(readFileSync(path, "utf8")) as DrawingSource).category;
      return own === category ? [] : [`${id}: ${own}, and its badges ${category}`];
    });
    expect(elsewhere).toEqual([]);
  });
});
