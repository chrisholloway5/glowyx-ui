import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { exportImage } from "../lib/image-export.js";
import {
  type ShrunkImage,
  type UseShrinkImagesOptions,
  type UseShrinkImagesReturn,
  useShrinkImages,
} from "./use-shrink-images.js";

vi.mock("../lib/image-export.js", () => ({ exportImage: vi.fn() }));

const blob = (size: number, type = "image/jpeg") => new Blob([new Uint8Array(size)], { type });

const photo = (name: string, type = "image/jpeg") =>
  new File([new Uint8Array(1000)], name, { type, lastModified: 1_700_000_000_000 });

/** A promise the test settles by hand, as a slow picture does. */
function deferred<T>() {
  let settle!: (value: T) => void;
  const promise = new Promise<T>((resolve) => {
    settle = resolve;
  });
  return { promise, settle };
}

const start = (options?: UseShrinkImagesOptions) =>
  renderHook((props: UseShrinkImagesOptions | undefined) => useShrinkImages(props), {
    initialProps: options,
    wrapper: StrictMode,
  });

/** Calls shrink inside act, so that the state the hook sets is flushed. */
function shrinkNow(
  result: { current: UseShrinkImagesReturn },
  files: File[],
  options?: { signal?: AbortSignal | undefined },
) {
  let answer: Promise<ShrunkImage[]> | undefined;
  act(() => {
    answer = result.current.shrink(files, options);
  });
  if (!answer) throw new Error("shrink gave no promise.");
  return answer;
}

/** Lets the microtask chain of a call under way reach the point it has reached. */
const flush = () => act(async () => {});

function Probe() {
  const { shrink, pending, done, total } = useShrinkImages();
  return <p>{`${typeof shrink}${pending}${done}${total}`}</p>;
}

describe("useShrinkImages", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(exportImage).mockResolvedValue(blob(400));
  });

  it("gives back smaller files in the same order, with the new ending and the old date", async () => {
    const { result } = start();
    const files = [photo("a.HEIC"), photo("b.jpg")];
    const out = await act(() => shrinkNow(result, files));
    expect(out.map((one) => one.file.name)).toEqual(["a.jpg", "b.jpg"]);
    expect(out.map((one) => one.changed)).toEqual([true, true]);
    expect(out[0]?.original).toBe(files[0]);
    expect(out[0]?.file.lastModified).toBe(1_700_000_000_000);
    expect(out[0]?.file.type).toBe("image/jpeg");
    expect(exportImage).toHaveBeenCalledWith(files[0], {
      maxSide: 2048,
      type: "image/jpeg",
      quality: 0.8,
    });
  });

  it("writes a PNG as WebP, which can be transparent", async () => {
    vi.mocked(exportImage).mockResolvedValue(blob(400, "image/webp"));
    const { result } = start();
    const png = photo("a.png", "image/png");
    const out = await act(() => shrinkNow(result, [png]));
    expect(exportImage).toHaveBeenCalledWith(png, {
      maxSide: 2048,
      type: "image/webp",
      quality: 0.8,
    });
    expect(out[0]?.file.name).toBe("a.webp");
    expect(out[0]?.file.type).toBe("image/webp");
  });

  it("leaves a GIF, an SVG, a text and one that would grow as they are", async () => {
    vi.mocked(exportImage).mockResolvedValue(blob(2000));
    const { result } = start();
    const [gif, svg, text, big] = [
      photo("a.gif", "image/gif"),
      photo("b.svg", "image/svg+xml"),
      photo("c.txt", "text/plain"),
      photo("d.jpg"),
    ];
    const out = await act(() => shrinkNow(result, [gif, svg, text, big]));
    expect(out.map((one) => one.changed)).toEqual([false, false, false, false]);
    expect(out.map((one) => one.file)).toEqual([gif, svg, text, big]);
    expect(exportImage).toHaveBeenCalledTimes(1);
  });

  it("leaves a picture that moves as it is, whatever its type", async () => {
    const text = (...parts: (string | number[])[]) =>
      new Uint8Array(
        parts.flatMap((part) =>
          typeof part === "string" ? [...part].map((letter) => letter.charCodeAt(0)) : part,
        ),
      );
    const size = [9, 9, 9, 9];
    const webp = (flags: number) => text("RIFF", size, "WEBPVP8X", size, [flags], "and the rest");
    const file = (name: string, bytes: Uint8Array<ArrayBuffer>, type: string) =>
      new File([bytes, new Uint8Array(900)], name, { type });
    const png = text([137], "PNG");
    const moving = [
      file("a.webp", webp(0x12), "image/webp"),
      file("b.png", text([...png], "IHDR", size, "acTL", size, "IDAT"), "image/png"),
      file("c.avif", text(size, "ftypavis", size), "image/avif"),
      file("d.png", text([...png], "IHDR", size, "acTL"), "image/apng"),
    ];
    const old = text("RIFF", size, "WEBPVP8 ", size, [2], "and the rest");
    const still = [
      file("d.webp", old, "image/webp"),
      file("e.webp", webp(0x10), "image/webp"),
      file("f.png", text([...png], "IHDR", size, "IDAT", size, "acTL"), "image/png"),
      file("g.avif", text(size, "ftypavif", size), "image/avif"),
      // A letter of its name says nothing.
      file("h.jpg", text("acTL"), "image/jpeg"),
    ];
    const { result } = start();
    const out = await act(() => shrinkNow(result, [...moving, ...still]));
    expect(out.map(({ changed }) => changed)).toEqual([
      ...[false, false, false, false],
      ...[true, true, true, true, true],
    ]);
  });

  it("tries a HEIC photo that Windows gives no type, and says when it can't be read", async () => {
    const broken = new Error("The picture couldn't be loaded.");
    vi.mocked(exportImage).mockRejectedValueOnce(broken);
    const { result } = start();
    const out = await act(() => shrinkNow(result, [photo("IMG_1.HEIC", ""), photo("notes", "")]));
    expect(out[0]).toMatchObject({ changed: false, error: broken });
    expect(out[1]).toMatchObject({ changed: false });
    expect(out[1]?.error).toBeUndefined();
  });

  it("writes what may be clear as WebP, and only a photo as JPEG", async () => {
    const { result } = start();
    const types = ["jpeg", "heic", "bmp", "png", "x-icon", "tiff", "jxl"];
    await act(() =>
      shrinkNow(
        result,
        types.map((type) => photo(type, `image/${type}`)),
      ),
    );
    expect(vi.mocked(exportImage).mock.calls.map(([, options]) => options?.type)).toEqual([
      ...["image/jpeg", "image/jpeg", "image/jpeg"],
      ...["image/webp", "image/webp", "image/webp", "image/webp"],
    ]);
  });

  it("hands back one that can't be read with its error, and the others go on", async () => {
    const broken = new Error("The picture couldn't be loaded.");
    vi.mocked(exportImage).mockRejectedValueOnce(broken).mockResolvedValue(blob(400));
    const { result } = start();
    const [bad, good] = [photo("a.heic"), photo("b.jpg")];
    const out = await act(() => shrinkNow(result, [bad, good]));
    expect(out[0]?.error).toBe(broken);
    expect(out[0]?.file).toBe(bad);
    expect(out[0]?.changed).toBe(false);
    expect(out[1]?.changed).toBe(true);
  });

  it("shrinks one after the other and says how many are ready", async () => {
    const first = deferred<Blob>();
    const second = deferred<Blob>();
    vi.mocked(exportImage).mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = start();
    const answer = shrinkNow(result, [photo("a.jpg"), photo("b.jpg")]);
    await flush();
    expect(result.current.pending).toBe(true);
    expect(result.current.total).toBe(2);
    expect(result.current.done).toBe(0);
    // The second picture waits for the first: only one is ever being written.
    expect(exportImage).toHaveBeenCalledTimes(1);

    await act(async () => first.settle(blob(400)));
    expect(result.current.done).toBe(1);
    expect(exportImage).toHaveBeenCalledTimes(2);

    await act(async () => second.settle(blob(400)));
    const out = await answer;
    expect(out.map((one) => one.changed)).toEqual([true, true]);
    expect(result.current.pending).toBe(false);
    expect(result.current.done).toBe(0);
    expect(result.current.total).toBe(0);
  });

  it("lets a second call wait its turn", async () => {
    const first = deferred<Blob>();
    vi.mocked(exportImage).mockReturnValueOnce(first.promise).mockResolvedValue(blob(400));
    const { result } = start();
    const a = shrinkNow(result, [photo("a.jpg")]);
    const b = shrinkNow(result, [photo("b.jpg")]);
    await flush();
    expect(result.current.pending).toBe(true);
    expect(result.current.total).toBe(2);
    expect(exportImage).toHaveBeenCalledTimes(1);

    await act(async () => first.settle(blob(400)));
    expect(await a).toHaveLength(1);
    expect(await b).toHaveLength(1);
    expect(result.current.pending).toBe(false);
    expect(result.current.done).toBe(0);
    expect(result.current.total).toBe(0);
  });

  it("rejects with the reason of its signal when it is aborted", async () => {
    const gate = deferred<Blob>();
    vi.mocked(exportImage).mockReturnValueOnce(gate.promise).mockResolvedValue(blob(400));
    const { result } = start();
    const controller = new AbortController();
    const answer = shrinkNow(result, [photo("a.jpg"), photo("b.jpg")], {
      signal: controller.signal,
    });
    // The handler goes on before the rejection, or Node calls it unhandled.
    const rejected = expect(answer).rejects.toThrow("Stopped");
    await flush();
    controller.abort(new Error("Stopped"));
    await act(async () => gate.settle(blob(400)));
    await rejected;
    expect(exportImage).toHaveBeenCalledTimes(1);
  });

  it("rejects when it is called off at the last picture", async () => {
    const gate = deferred<Blob>();
    vi.mocked(exportImage).mockReturnValueOnce(gate.promise);
    const { result } = start();
    const controller = new AbortController();
    const answer = shrinkNow(result, [photo("a.jpg")], { signal: controller.signal });
    const rejected = expect(answer).rejects.toThrow("Stopped");
    await flush();
    controller.abort(new Error("Stopped"));
    await act(async () => gate.settle(blob(400)));
    await rejected;
  });

  it("rejects without waiting for the picture it is at, for which the next call waits", async () => {
    const gate = deferred<Blob>();
    vi.mocked(exportImage).mockReturnValueOnce(gate.promise);
    const { result } = start();
    const controller = new AbortController();
    const { signal } = controller;
    const first = shrinkNow(result, [photo("a.jpg"), photo("b.jpg")], { signal });
    const waiting = shrinkNow(result, [photo("c.jpg")], { signal });
    const ends = Promise.allSettled([first, waiting]);
    await flush();
    await act(async () => controller.abort(new Error("Stopped")));
    expect((await ends).map(({ status }) => status)).toEqual(["rejected", "rejected"]);
    // What was called off won't come, and isn't counted.
    expect(result.current).toMatchObject({ pending: true, done: 0, total: 0 });

    const next = shrinkNow(result, [photo("d.jpg")]);
    await flush();
    expect(exportImage).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ pending: true, done: 0, total: 1 });
    await act(async () => gate.settle(blob(400)));
    expect(await next).toHaveLength(1);
    expect(exportImage).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ pending: false, done: 0, total: 0 });
  });

  it("counts for a call that waits no picture of one that was called off", async () => {
    const gates = [deferred<Blob>(), deferred<Blob>()];
    for (const { promise } of gates) vi.mocked(exportImage).mockReturnValueOnce(promise);
    const { result } = start();
    const controller = new AbortController();
    const first = shrinkNow(result, [photo("a.jpg")], { signal: controller.signal });
    const rejected = expect(first).rejects.toThrow("Stopped");
    const next = shrinkNow(result, [photo("b.jpg")]);
    await flush();
    await act(async () => controller.abort(new Error("Stopped")));
    await rejected;
    await act(async () => gates[0]?.settle(blob(400)));
    // The first has ended, and the second is at its picture.
    expect(exportImage).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ pending: true, done: 0, total: 1 });
    await act(async () => gates[1]?.settle(blob(400)));
    expect(await next).toHaveLength(1);
    expect(result.current.pending).toBe(false);
  });

  it("stays at rest when the signal is aborted after the end", async () => {
    const { result } = start();
    const controller = new AbortController();
    await act(() => shrinkNow(result, [photo("a.jpg")], { signal: controller.signal }));
    await act(async () => controller.abort());
    expect(result.current).toMatchObject({ pending: false, done: 0, total: 0 });
  });

  it("rejects at once when the signal is already aborted", async () => {
    const { result } = start();
    const controller = new AbortController();
    controller.abort(new Error("Stopped"));
    await expect(
      result.current.shrink([photo("a.jpg")], { signal: controller.signal }),
    ).rejects.toThrow("Stopped");
    expect(exportImage).not.toHaveBeenCalled();
  });

  it("begins no more file after unmounting, and its promise still settles", async () => {
    const gate = deferred<Blob>();
    vi.mocked(exportImage).mockReturnValueOnce(gate.promise).mockResolvedValue(blob(400));
    const { result, unmount } = start();
    const files = [photo("a.jpg"), photo("b.jpg"), photo("c.jpg")];
    const answer = shrinkNow(result, files);
    await flush();
    unmount();
    await act(async () => gate.settle(blob(400)));
    const out = await answer;
    expect(out.map((one) => one.changed)).toEqual([true, false, false]);
    expect(out[1]?.file).toBe(files[1]);
    expect(out[2]?.original).toBe(files[2]);
    expect(exportImage).toHaveBeenCalledTimes(1);
  });

  it("reads the options when shrink is called, not when they change", async () => {
    const { result, rerender } = start({ maxSide: 4000 });
    const first = photo("a.jpg");
    const answer = shrinkNow(result, [first]);
    rerender({ maxSide: 100 });
    await act(async () => answer);
    expect(exportImage).toHaveBeenCalledWith(first, {
      maxSide: 4000,
      type: "image/jpeg",
      quality: 0.8,
    });

    const second = photo("b.jpg");
    const next = shrinkNow(result, [second]);
    await act(async () => next);
    expect(exportImage).toHaveBeenLastCalledWith(second, {
      maxSide: 100,
      type: "image/jpeg",
      quality: 0.8,
    });
  });

  it("keeps shrink the same in every render", () => {
    const { result, rerender } = start({ maxSide: 100 });
    const { shrink } = result.current;
    rerender({ maxSide: 200 });
    expect(result.current.shrink).toBe(shrink);
  });

  it("is quiet on a server", () => {
    expect(renderToString(<Probe />)).toBe("<p>functionfalse00</p>");
  });
});
