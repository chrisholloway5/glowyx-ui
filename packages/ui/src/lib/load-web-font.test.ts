import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadWebFont, type WebFontRequest } from "./load-web-font.js";

/** The page's fonts, which jsdom doesn't have. A test answers each file itself. */
class FakeFace {
  static all: FakeFace[] = [];
  weight: string;
  style: string;
  stretch: string;
  arrive!: () => void;
  fail!: () => void;
  loaded: Promise<FakeFace>;
  constructor(
    public family: string,
    public src: string,
    { weight = "normal", style = "normal", stretch = "normal" } = {},
  ) {
    this.weight = weight;
    this.style = style;
    this.stretch = stretch;
    this.loaded = new Promise((resolve, reject) => {
      this.arrive = () => resolve(this);
      this.fail = () => reject(new Error("no file"));
    });
    FakeFace.all.push(this);
  }
  load() {
    return this.loaded;
  }
}

const page = {
  faces: new Set<FakeFace>(),
  load: vi.fn(async (font: string) =>
    [...page.faces].filter(({ family }) => font.includes(`"${family}"`)),
  ),
  check: vi.fn(() => false),
};

beforeEach(() => {
  FakeFace.all = [];
  page.faces.clear();
  page.load.mockClear();
  page.check.mockReturnValue(false);
  vi.stubGlobal("FontFace", FakeFace);
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      add: (face: FakeFace) => page.faces.add(face),
      load: page.load,
      check: page.check,
      [Symbol.iterator]: () => page.faces[Symbol.iterator](),
    },
  });
});
afterEach(async () => {
  // What is still on its way would keep its place among the four.
  for (let left = -1; left !== FakeFace.all.length; await settle()) {
    left = FakeFace.all.length;
    for (const face of FakeFace.all) face.arrive();
    for (const link of document.querySelectorAll("link")) link.dispatchEvent(new Event("load"));
  }
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "fonts");
  for (const link of document.querySelectorAll("link")) link.remove();
});

/** Lets a source and what follows from it answer. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe("loadWebFont", () => {
  it("asks for at most four files at a time", async () => {
    const all = ["A", "B", "C", "D", "E", "F"].map((letter) =>
      loadWebFont(`Queue ${letter}`, { source: () => `/${letter}.woff2` }),
    );
    await settle();
    expect(FakeFace.all).toHaveLength(4);
    FakeFace.all[0]?.arrive();
    FakeFace.all[1]?.fail();
    await expect(all[1]).rejects.toThrow("no file");
    await settle();
    expect(FakeFace.all).toHaveLength(6);
    for (const face of FakeFace.all) face.arrive();
    await expect(all[5]).resolves.toBe('"Queue F", ui-sans-serif, system-ui, sans-serif');
  });

  it("asks once for a variable font, with the span of its axes", async () => {
    const done = loadWebFont(
      {
        family: "Wide",
        variable: true,
        weights: [900, 100, 400],
        axes: [{ tag: "wdth", min: 62.5, max: 125 }],
      },
      { weights: [400, 700], source: () => "/wide.woff2" },
    );
    await settle();
    expect(FakeFace.all).toHaveLength(1);
    expect(FakeFace.all[0]).toMatchObject({ weight: "100 900", stretch: "62.5% 125%" });
    FakeFace.all[0]?.arrive();
    await done;
  });

  it("asks for the nearest weight that a font has, and for no italics that it lacks", async () => {
    const source = vi.fn(() => "local('Few')");
    const font = { family: "Few", weights: [400, 700], italic: false };
    const done = loadWebFont(font, { weights: [300, 500, 600], italic: true, source });
    await settle();
    expect(source.mock.calls).toEqual([
      [expect.objectContaining({ weight: 400, italic: false })],
      [expect.objectContaining({ weight: 700, italic: false })],
    ]);
    expect(FakeFace.all[0]?.src).toBe("local('Few')");
    for (const face of FakeFace.all) face.arrive();
    await done;
  });

  it("passes the letters on, and asks for none that a whole font has", async () => {
    const source = vi.fn(({ text }: WebFontRequest) => `/cut.woff2?text=${text ?? "all"}`);
    const load = async (text?: string) => {
      const done = loadWebFont("Cut", { source, text });
      await settle();
      for (const face of FakeFace.all) face.arrive();
      await done;
    };
    await load("Cut");
    await load();
    await load("Other");
    expect(FakeFace.all.map(({ src }) => src)).toEqual([
      'url("/cut.woff2?text=Cut")',
      'url("/cut.woff2?text=all")',
    ]);
  });

  it("takes any other address for a stylesheet, and puts it into the page once", async () => {
    const source = () => "/fonts?family=Sheet";
    const regular = loadWebFont("Sheet", { source });
    const bold = loadWebFont("Sheet", { source, weights: [700] });
    await settle();
    const links = document.querySelectorAll<HTMLLinkElement>("link[rel=stylesheet]");
    expect(links).toHaveLength(1);
    page.faces.add(new FakeFace("Sheet", ""));
    links[0]?.dispatchEvent(new Event("load"));
    await expect(regular).resolves.toContain('"Sheet"');
    await bold;
    expect(page.load).toHaveBeenCalledWith('700 16px "Sheet"', undefined);
  });

  it("says when a stylesheet doesn't come, or hasn't the font, and takes the first out", async () => {
    const missing = loadWebFont("Missing", { source: () => "/missing.css" });
    const other = loadWebFont("Absent", { source: () => "/other.css" });
    await settle();
    const [first, second] = document.querySelectorAll("link");
    first?.dispatchEvent(new Event("error"));
    second?.dispatchEvent(new Event("load"));
    await expect(missing).rejects.toThrow("missing.css couldn't be loaded");
    await expect(other).rejects.toThrow('has no font "Absent"');
    expect([...document.querySelectorAll("link")]).toEqual([second]);
  });

  it("fails when the source has no address, or fails itself", async () => {
    await expect(loadWebFont("Unknown", { source: () => null })).rejects.toThrow("no address");
    const broken = async () => {
      throw new Error("offline");
    };
    await expect(loadWebFont("Offline", { source: broken })).rejects.toThrow("offline");
    expect(FakeFace.all).toHaveLength(0);
  });
});
