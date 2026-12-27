import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Item } from "../../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../../apps/docs/src/content/kinds.ts";
import { loadLibrary } from "../../items/library.ts";
import { picturesIn } from "../pages/pictures.ts";
import { cropInside, cropRound, farApart, ROOM, roomBeside, SHAPE, staysWhole } from "./crop.ts";
import { sayLittle } from "./look.ts";
import {
  exampleOf,
  hashes,
  pictureFile,
  picturesOf,
  readMade,
  shareOf,
  tidy,
  toTake,
  writeMade,
} from "./shots.ts";

const library = await loadLibrary();
const item = (id: string) => library.byId.get(id) as Item;

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "glowyx-pictures-"));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));
const put = (...names: string[]) => {
  for (const name of names) writeFileSync(join(folder, name), "");
};

describe("the crop round a piece", () => {
  const middle = ({ x, y, width, height }: ReturnType<typeof cropRound>) => [
    x + width / 2,
    y + height / 2,
  ];

  it("has the shape of the plate and the piece in its middle", () => {
    const crop = cropRound({ x: 300, y: 200, width: 40, height: 40 });
    expect(crop.width / crop.height).toBeCloseTo(SHAPE);
    expect(middle(crop)).toEqual([320, 220]);
    // Not closer than two and a half times its size.
    expect(crop.width).toBe(256);
  });

  it("holds all of a piece with room round it", () => {
    const box = { x: 100, y: 200, width: 400, height: 260 };
    const crop = cropRound(box);
    expect(crop.y).toBeLessThanOrEqual(box.y - ROOM);
    expect(crop.x + crop.width).toBeGreaterThanOrEqual(box.x + box.width + ROOM);
    expect(middle(crop)).toEqual([300, 330]);
  });

  it("shows the beginning of what is too long, or its end or all of it when told", () => {
    const box = { x: 100, y: 200, width: 320, height: 900 };
    const top = cropRound(box);
    expect([top.y, top.width]).toEqual([200 - ROOM, 480]);
    const end = cropRound(box, { end: true });
    expect(end.y + end.height).toBeCloseTo(1100 + ROOM);
    const whole = cropRound(box, { whole: true });
    expect(whole.y).toBeCloseTo(200 - ROOM);
    expect(whole.height).toBeCloseTo(900 + 2 * ROOM);
  });

  it("stays inside a background", () => {
    expect(cropInside({ x: 0, y: 10, width: 480, height: 500 })).toEqual({
      x: 0,
      y: 110,
      width: 480,
      height: 300,
    });
  });

  it("gets room for a shadow beside a window, but no other layout", () => {
    for (const width of [320, 400, 480, 688]) {
      const wider = width + 2 * roomBeside(width);
      expect(roomBeside(width), String(width)).toBeGreaterThan(30);
      expect(wider, String(width)).toBeLessThan(width < 640 ? 640 : 768);
    }
  });

  it("tells a row that has broken in two", () => {
    expect(staysWhole({ height: 40 }, { height: 44 })).toBe(true);
    expect(staysWhole({ height: 40 }, { height: 88 })).toBe(false);
  });

  it("doesn't cut the words on a background", () => {
    const box = { x: 0, y: 10, width: 480, height: 500 };
    expect(cropInside(box, 90).y).toBe(90 - ROOM);
    expect(cropInside(box, 20).y).toBe(10);
    expect(cropInside(box, 200).y).toBe(110);
    expect(cropInside(box, 10).y).toBe(10 - ROOM);
  });

  it("tells a message in the corner from a menu under its button", () => {
    const button = { x: 300, y: 200, width: 80, height: 36 };
    expect(farApart(button, { x: 280, y: 244, width: 160, height: 200 })).toBe(false);
    expect(farApart(button, { x: 300, y: 900, width: 360, height: 70 })).toBe(true);
  });
});

describe("which pictures are taken", () => {
  it("gives one to what draws something, three to a section and none to the rest", () => {
    expect(picturesOf(item("button"))).toEqual([{ id: "button" }]);
    expect(picturesOf(item("analytics-dashboard")).map(({ width }) => width)).toEqual([
      1280, 768, 360,
    ]);
    expect(picturesOf(item("use-in-view"))).toEqual([]);
    expect(pictureFile({ id: "a", width: 360 }, "dark")).toBe("a-360-dark.webp");
  });

  it("shows an example that the piece has", () => {
    const strange = library.items.filter(isDrawn).filter((piece) => {
      const example = exampleOf(piece);
      return example !== undefined && !piece.examples.includes(example);
    });
    expect(strange.map(({ id }) => id)).toEqual([]);
  });

  it("gives a whole template one for each of its pages, the first under its own name", () => {
    for (const template of library.items) {
      if (template.kind !== "template") continue;
      const shots = picturesOf(template);
      expect(shots.map(({ page }) => page)).toEqual(template.pages.map(({ path }) => path));
      expect(shots.map(({ query }) => query)).toEqual(template.pages.map(({ query }) => query));
      expect(shots[0]).toEqual({ id: template.id, width: 1280, page: "/" });
      expect(new Set(shots.map(({ id }) => id)).size).toBe(shots.length);
    }
  });

  it("knows a piece by all that its picture depends on", () => {
    const read = library.files;
    const plain = hashes(library, []);
    const dressed = hashes(library, ["packages/ui/src/styles/tokens.css"]);
    expect(plain(item("button"))).toBe(hashes({ ...library, files: read }, [])(item("button")));
    expect(plain(item("button"))).not.toBe(plain(item("badge")));
    expect(plain(item("button"))).not.toBe(dressed(item("button")));
    const told = { ...item("button"), picture: { press: "Save" } } as Item;
    expect(plain(told)).not.toBe(plain(item("button")));
  });

  it("begins with what has none, and leaves out what is up to date", () => {
    const [a, b, c] = [item("button"), item("badge"), item("card")] as const;
    const hash = ({ id }: Item) => `${id}-now`;
    put("button-light.webp", "button-dark.webp", "badge-light.webp", "badge-dark.webp");
    const made = { button: "button-now", badge: "badge-before" };
    expect(toTake([a, b, c], hash, made, folder).map(({ id }) => id)).toEqual(["card", "badge"]);
    // A note without its picture counts for nothing.
    rmSync(join(folder, "button-dark.webp"));
    expect(toTake([a], hash, made, folder)).toEqual([a]);
    expect(toTake([item("use-in-view")], hash, {}, folder)).toEqual([]);
  });

  it("shares the work among runs so that each piece has one", () => {
    const all = [1, 2, 3, 4, 5, 6, 7];
    const shares = [1, 2, 3].map((part) => shareOf(all, part, 3));
    expect(shares.flat().sort()).toEqual(all);
  });

  it("puts the notes of all runs together and removes what belongs to no piece", () => {
    put(
      "button-light.webp",
      "button-dark.webp",
      "gone-light.webp",
      "analytics-dashboard-360-dark.webp",
    );
    writeMade(folder, { button: "1", gone: "1" });
    writeMade(folder, { button: "2" }, "made-2.json");
    expect(readMade(folder)).toEqual({ button: "2", gone: "1" });
    expect(tidy(library.items, folder)).toBe(1);
    expect(readdirSync(folder).sort()).toEqual([
      "analytics-dashboard-360-dark.webp",
      "button-dark.webp",
      "button-light.webp",
      "made.json",
    ]);
    expect(readMade(folder)).toEqual({ button: "2" });
  });

  it("lists for the site what is there in both modes", () => {
    put("button-light.webp", "button-dark.webp", "badge-light.webp");
    put("analytics-dashboard-768-light.webp", "analytics-dashboard-768-dark.webp");
    expect(picturesIn(library.items, folder)).toEqual({
      button: [null],
      "analytics-dashboard": [768],
    });
    expect(picturesIn(library.items, join(folder, "nowhere"))).toEqual({});
  });
});

it("finds the plate that is nearly empty, and two that look the same", async () => {
  const plate = (id: string, size: number) =>
    sharp({ create: { width: 640, height: 400, channels: 3, background: "#fff" } })
      .composite([
        { input: { create: { width: size, height: size, channels: 3, background: "#00f" } } },
      ])
      .webp()
      .toFile(join(folder, `${id}-light.webp`));
  await Promise.all([plate("dot", 20), plate("one", 300), plate("two", 300), plate("full", 390)]);
  const all = ["dot", "one", "two", "full"];
  expect(await sayLittle(folder, ["dot", "one", "full"], all)).toEqual([
    "dot: 0.2% of its plate is filled",
    "one: looks like two",
  ]);
});

describe("what entries say about their pictures", () => {
  it("names an example of the piece", () => {
    for (const each of library.items.filter(isDrawn)) {
      const { example } = each.picture ?? {};
      if (example) expect(each.examples, each.id).toContain(example);
      expect(existsSync(join(library.root, `apps/docs/src/examples/${each.examples[0]}.tsx`))).toBe(
        true,
      );
    }
  });
});
