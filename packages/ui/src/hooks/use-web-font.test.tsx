import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WebFont, WebFontRequest } from "../lib/load-web-font.js";
import { type UseWebFontOptions, useWebFont } from "./use-web-font.js";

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

function Sample({ font, ...options }: UseWebFontOptions & { font: string | WebFont }) {
  const { status, fontFamily, retry } = useWebFont(font, options);
  return (
    <>
      <p style={{ fontFamily }}>{status}</p>
      <button type="button" onClick={retry}>
        Again
      </button>
    </>
  );
}
const statuses = () => screen.getAllByRole("paragraph").map((text) => text.textContent);
const familyOf = (text = screen.getByRole("paragraph")) => text.style.fontFamily;
/** Lets a source and what follows from it answer. */
const settle = () => act(async () => {});
const answer = (how: "arrive" | "fail", faces = FakeFace.all) =>
  act(async () => {
    for (const face of faces) face[how]();
  });

describe("useWebFont", () => {
  it("asks once for a font that two need, and has both in it when it is there", async () => {
    const source = vi.fn(({ family, weight }: WebFontRequest) => `/${family}-${weight}.woff2`);
    render(
      <StrictMode>
        <Sample font="Twice" source={source} fallback="Georgia, serif" />
        <Sample font="Twice" source={source} fallback="Georgia, serif" />
      </StrictMode>,
    );
    expect(statuses()).toEqual(["loading", "loading"]);
    await settle();
    expect(source).toHaveBeenCalledTimes(1);
    expect(FakeFace.all.map(({ src }) => src)).toEqual(['url("/Twice-400.woff2")']);
    const [first] = screen.getAllByRole("paragraph");
    expect(familyOf(first)).toBe("Georgia, serif");
    await answer("arrive");
    expect(statuses()).toEqual(["ready", "ready"]);
    expect(familyOf(first)).toBe("Twice, Georgia, serif");
    expect(page.faces.size).toBe(1);
  });

  it("stays in the fallback after an error, and asks again when it is told to", async () => {
    const source = () => "/broken.woff2";
    const { unmount } = render(<Sample font="Broken" source={source} />);
    await settle();
    await answer("fail");
    expect(statuses()).toEqual(["error"]);
    expect(familyOf()).toBe("ui-sans-serif, system-ui, sans-serif");
    unmount();
    render(<Sample font="Broken" source={source} />);
    await settle();
    expect(statuses()).toEqual(["error"]);
    expect(FakeFace.all).toHaveLength(1);

    act(() => screen.getByRole("button").click());
    expect(statuses()).toEqual(["loading"]);
    await settle();
    await answer("arrive", FakeFace.all.slice(1));
    expect(statuses()).toEqual(["ready"]);
  });

  it("waits while when is false", async () => {
    const source = vi.fn(() => "/later.woff2");
    const { rerender } = render(<Sample font="Later" source={source} when={false} />);
    await settle();
    expect(statuses()).toEqual(["idle"]);
    expect(source).not.toHaveBeenCalled();
    rerender(<Sample font="Later" source={source} />);
    await settle();
    expect(source).toHaveBeenCalledTimes(1);
  });

  it("asks for nothing on a server, and shows the fallback there", () => {
    const source = vi.fn(() => "/server.woff2");
    const html = renderToString(<Sample font={{ family: "S", class: "slab" }} source={source} />);
    expect(html).toContain("loading");
    expect(html).toContain("ui-serif, Georgia, serif");
    expect(source).not.toHaveBeenCalled();
  });

  it("changes to another font", async () => {
    const source = ({ family }: WebFontRequest) => `/${family}.woff2`;
    const { rerender } = render(<Sample font="One" source={source} />);
    await settle();
    await answer("arrive");
    rerender(<Sample font="Two" source={source} />);
    expect(statuses()).toEqual(["loading"]);
    expect(familyOf()).not.toContain("Two");
    await settle();
    await answer("arrive");
    expect(familyOf()).toContain("Two");
  });

  it("is ready only with all its weights", async () => {
    render(<Sample font="Pair" weights={[400, 700]} source={({ weight }) => `/${weight}.woff2`} />);
    await settle();
    await answer("arrive", FakeFace.all.slice(0, 1));
    expect(statuses()).toEqual(["loading"]);
    await answer("arrive");
    expect(statuses()).toEqual(["ready"]);
  });

  it("finds a font that the page has a rule for, under Fontsource's name too", async () => {
    page.faces.add(new FakeFace("Own Variable", "", { weight: "100 900" }));
    page.check.mockReturnValue(true);
    const source = vi.fn(() => "/own.woff2");
    render(<Sample font="Own" weights={[650]} source={source} />);
    await settle();
    expect(statuses()).toEqual(["ready"]);
    expect(familyOf()).toContain("Own Variable");
    expect(source).not.toHaveBeenCalled();
  });

  it("doesn't take the page's regular for a bold", async () => {
    page.faces.add(new FakeFace("Regular", "", { weight: "400" }));
    const source = vi.fn(() => "/bold.woff2");
    render(<Sample font="Regular" weights={[700]} source={source} />);
    await settle();
    expect(source).toHaveBeenCalledTimes(1);
  });

  it("is an error without a source, when nobody has the font", async () => {
    render(<Sample font="Nobody's" />);
    await settle();
    expect(statuses()).toEqual(["error"]);
  });

  it("asks a source for what couldn't be had without one", async () => {
    const { rerender } = render(<Sample font="Late Source" />);
    await settle();
    expect(statuses()).toEqual(["error"]);
    rerender(<Sample font="Late Source" source={() => "/late.woff2"} />);
    await settle();
    expect(statuses()).toEqual(["loading"]);
    FakeFace.all[0]?.arrive();
    await settle();
    expect(statuses()).toEqual(["ready"]);
  });

  it("uses a stack of system fonts as it is, on a server too", () => {
    const font: WebFont = { family: "System Code", source: "system", stack: "Consolas, monospace" };
    expect(renderToString(<Sample font={font} />)).toContain("Consolas, monospace");
    render(<Sample font={font} />);
    expect(statuses()).toEqual(["ready"]);
    expect(familyOf()).toBe("Consolas, monospace");
  });
});
