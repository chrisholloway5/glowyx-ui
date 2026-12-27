import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type PreloadFile, usePreload } from "./use-preload.js";

const images: FakeImage[] = [];
const sounds: FakeAudio[] = [];
const fonts: FakeFontFace[] = [];
const added: unknown[] = [];

const addresses = (): string[] => [...images, ...sounds, ...fonts].map((file) => file.src);

class FakeImage {
  src = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  settle = (ok: boolean) => {
    (ok ? this.onload : this.onerror)?.();
  };
}

class FakeAudio {
  src = "";
  preload = "";
  oncanplaythrough: (() => void) | null = null;
  onerror: (() => void) | null = null;
  settle = (ok: boolean) => {
    (ok ? this.oncanplaythrough : this.onerror)?.();
  };
}

class FakeFontFace {
  family = "";
  src = "";
  private answers: ((ok: boolean) => void)[] = [];
  load = () =>
    new Promise<FakeFontFace>((resolve, reject) => {
      this.answers.push((ok) => (ok ? resolve(this) : reject(new Error("no font"))));
    });
  settle = (ok: boolean) => {
    for (const answer of this.answers) answer(ok);
  };
}

// The hook asks the browser with `new`, and these stand in for it. They have to be functions and not
// arrows, since only a function can be called with `new`.
function makeImage() {
  const made = new FakeImage();
  images.push(made);
  return made;
}
function makeAudio() {
  const made = new FakeAudio();
  sounds.push(made);
  return made;
}
function makeFontFace(family: string, source: string) {
  const made = new FakeFontFace();
  made.family = family;
  made.src = JSON.parse(source.slice(4, -1));
  fonts.push(made);
  return made;
}

function refuse() {
  throw new SyntaxError("No such family");
}

const pictures: readonly PreloadFile[] = [
  { src: "/a.jpg", as: "image" },
  { src: "/b.jpg", as: "image" },
];

/** The file the browser was asked for at `index`, in the order the hook asked for them. */
const asked = (index: number) => {
  const file = [...images, ...sounds, ...fonts][index];
  if (!file) throw new Error(`Nothing was asked for at ${index}.`);
  return file;
};

/** Lets the answer of a file reach the hook, as it does in a browser. */
const settle = async (index: number, ok: boolean) => {
  await act(async () => {
    asked(index).settle(ok);
  });
};

const flush = () => act(async () => {});

beforeEach(() => {
  images.length = 0;
  sounds.length = 0;
  fonts.length = 0;
  added.length = 0;
  vi.stubGlobal("Image", makeImage);
  vi.stubGlobal("Audio", makeAudio);
  vi.stubGlobal("FontFace", makeFontFace);
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { add: (face: unknown) => added.push(face) },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Probe({ files, enabled = true }: { files: readonly PreloadFile[]; enabled?: boolean }) {
  const { status, loaded, total } = usePreload(files, { enabled });
  return <p>{`${status} ${loaded}/${total}`}</p>;
}

describe("usePreload", () => {
  it("counts what is there and calls onDone once", async () => {
    const onDone = vi.fn();
    const { result } = renderHook(() => usePreload(pictures, { onDone }));
    expect(result.current).toEqual({ status: "loading", loaded: 0, total: 2, failed: [] });
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg"]);
    await settle(0, true);
    expect(result.current.loaded).toBe(1);
    expect(onDone).not.toHaveBeenCalled();
    await settle(1, true);
    expect(result.current).toEqual({ status: "done", loaded: 2, total: 2, failed: [] });
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith([]);
  });

  it("never has more than atOnce on the way at the same time", async () => {
    const many: readonly PreloadFile[] = [
      { src: "/a.jpg", as: "image" },
      { src: "/b.jpg", as: "image" },
      { src: "/c.jpg", as: "image" },
      { src: "/d.jpg", as: "image" },
      { src: "/e.jpg", as: "image" },
    ];
    const { result } = renderHook(() => usePreload(many, { atOnce: 2 }));
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg"]);
    await settle(0, true);
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg", "/c.jpg"]);
    await settle(1, true);
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg", "/c.jpg", "/d.jpg"]);
    expect(result.current.loaded).toBe(2);
  });

  it("starts nothing again for a new array of the same files", async () => {
    const { rerender, result } = renderHook(({ list }) => usePreload(list), {
      initialProps: { list: pictures },
    });
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg"]);
    rerender({ list: [...pictures] });
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg"]);
    await settle(0, true);
    rerender({ list: [...pictures] });
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg"]);
    expect(result.current.loaded).toBe(1);
  });

  it("keeps what is there when the list changes, and loads only what is new", async () => {
    const { rerender, result } = renderHook(({ list }) => usePreload(list), {
      initialProps: { list: pictures },
    });
    await settle(0, true);
    rerender({ list: [...pictures, { src: "/c.jpg", as: "image" }] });
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg", "/c.jpg"]);
    expect(result.current).toEqual({ status: "loading", loaded: 1, total: 3, failed: [] });
    rerender({ list: pictures });
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg", "/c.jpg"]);
    expect(result.current.loaded).toBe(1);
  });

  it("names a failed file and lets the rest go on", async () => {
    const onDone = vi.fn();
    const { result } = renderHook(() => usePreload(pictures, { onDone }));
    await settle(0, false);
    expect(result.current.failed).toEqual(["/a.jpg"]);
    expect(result.current.status).toBe("loading");
    await settle(1, true);
    expect(result.current).toEqual({ status: "done", loaded: 1, total: 2, failed: ["/a.jpg"] });
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith(["/a.jpg"]);
  });

  it("counts a font without a family as failed, without asking for it", async () => {
    const { result } = renderHook(() =>
      usePreload([
        { src: "/a.woff2", as: "font" },
        { src: "/b.jpg", as: "image" },
      ]),
    );
    await flush();
    expect(fonts).toHaveLength(0);
    expect(result.current.failed).toEqual(["/a.woff2"]);
    expect(result.current.status).toBe("loading");
    await settle(0, true);
    expect(result.current.status).toBe("done");
  });

  it("adds a font that came to document.fonts", async () => {
    const { result } = renderHook(() =>
      usePreload([{ src: "/a.woff2", as: "font", family: "Harbour" }]),
    );
    expect(fonts[0]?.src).toBe("/a.woff2");
    expect(fonts[0]?.family).toBe("Harbour");
    await settle(0, true);
    expect(added).toHaveLength(1);
    expect(result.current.status).toBe("done");
  });

  it("waits for a sound to be ready to play through", async () => {
    const { result } = renderHook(() => usePreload([{ src: "/gull.ogg", as: "audio" }]));
    expect(sounds).toHaveLength(1);
    expect(sounds[0]?.preload).toBe("auto");
    await settle(0, true);
    expect(result.current).toEqual({ status: "done", loaded: 1, total: 1, failed: [] });
  });

  it("counts a font as failed whose name the browser refuses", async () => {
    vi.stubGlobal("FontFace", refuse);
    const { result } = renderHook(() =>
      usePreload([{ src: "/a.woff2", as: "font", family: "1," }]),
    );
    await flush();
    expect(result.current).toMatchObject({ status: "done", failed: ["/a.woff2"] });
  });

  it("asks again for an address that is now something else", async () => {
    const { rerender, result } = renderHook(({ list }) => usePreload(list), {
      initialProps: { list: [{ src: "/a.woff2", as: "font" }] as readonly PreloadFile[] },
    });
    await flush();
    expect(result.current.failed).toEqual(["/a.woff2"]);
    rerender({ list: [{ src: "/a.woff2", as: "font", family: "Harbour" }] });
    expect(result.current.status).toBe("loading");
    await settle(0, true);
    expect(result.current).toEqual({ status: "done", loaded: 1, total: 1, failed: [] });
  });

  it("counts the same address once", () => {
    const { result } = renderHook(() =>
      usePreload([
        { src: "/a.jpg", as: "image" },
        { src: "/a.jpg", as: "image" },
        { src: "/b.jpg", as: "image" },
      ]),
    );
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg"]);
    expect(result.current.total).toBe(2);
  });

  it("starts no further file after the component is gone", async () => {
    const onDone = vi.fn();
    const { unmount } = renderHook(() => usePreload(pictures, { atOnce: 1, onDone }));
    expect(addresses()).toEqual(["/a.jpg"]);
    unmount();
    await settle(0, true);
    expect(addresses()).toEqual(["/a.jpg"]);
    expect(onDone).not.toHaveBeenCalled();
  });

  it("starts nothing while it is off, and goes on when it is turned on", () => {
    const { rerender, result } = renderHook(({ on }) => usePreload(pictures, { enabled: on }), {
      initialProps: { on: false },
    });
    expect(result.current.status).toBe("idle");
    expect(images).toHaveLength(0);
    rerender({ on: true });
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg"]);
    expect(result.current.status).toBe("loading");
  });

  it("lets a file on its way finish when it is turned off, and starts none more", async () => {
    const { rerender, result } = renderHook(
      ({ on }) => usePreload(pictures, { enabled: on, atOnce: 1 }),
      { initialProps: { on: true } },
    );
    expect(addresses()).toEqual(["/a.jpg"]);
    rerender({ on: false });
    await settle(0, true);
    expect(addresses()).toEqual(["/a.jpg"]);
    expect(result.current.status).toBe("idle");
    rerender({ on: true });
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg"]);
  });

  it("is done at once for an empty list, and says nothing", () => {
    const onDone = vi.fn();
    const { result } = renderHook(() => usePreload([], { onDone }));
    expect(result.current).toEqual({ status: "done", loaded: 0, total: 0, failed: [] });
    expect(onDone).not.toHaveBeenCalled();
  });

  it("loads each file once in StrictMode", () => {
    renderHook(() => usePreload(pictures), { wrapper: StrictMode });
    expect(addresses()).toEqual(["/a.jpg", "/b.jpg"]);
  });

  it("is loading on a server, idle when off, and done for an empty list", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(renderToString(<Probe files={pictures} />)).toContain("loading 0/2");
    expect(renderToString(<Probe files={pictures} enabled={false} />)).toContain("idle 0/2");
    expect(renderToString(<Probe files={[]} />)).toContain("done 0/0");
    expect(error).not.toHaveBeenCalled();
  });
});
