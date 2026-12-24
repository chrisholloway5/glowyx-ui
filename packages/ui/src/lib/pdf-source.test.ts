import { afterEach, describe, expect, it, vi } from "vitest";
import { createPdfSource, type PdfJs } from "./pdf-source.js";

interface Task {
  promise: Promise<unknown>;
  cancel: ReturnType<typeof vi.fn>;
  finish: () => void;
  fail: (error: Error) => void;
}

const named = (name: string, more: object = {}) => Object.assign(new Error(name), { name }, more);

/** pdf.js with a document of A4 pages, whose drawings end when the test says so. */
function stub({ pages = 3, fails = () => undefined as Error | undefined, items = [] as object[] }) {
  const tasks: Task[] = [];
  const asked: Record<string, unknown>[] = [];
  const scales: number[] = [];
  const cleaned: number[] = [];
  const destroy = vi.fn(async () => {});
  const pdf = {
    numPages: pages,
    getPage: async (number: number) => {
      if (number === 2) throw new Error("a bad page");
      return {
        getViewport: ({ scale }: { scale: number }) => ({
          width: 600 * scale,
          height: 900 * scale,
          transform: [scale, 0, 0, -scale, 0, 900 * scale],
        }),
        render: ({ viewport }: { viewport: { width: number } }) => {
          scales.push(viewport.width / 600);
          let finish = () => {};
          let fail = (_: Error) => {};
          const promise = new Promise<void>((resolve, reject) => {
            finish = resolve;
            fail = reject;
          });
          const cancel = vi.fn(() => fail(named("RenderingCancelledException")));
          tasks.push({ promise, cancel, finish, fail });
          return { promise, cancel };
        },
        getTextContent: async () => ({ items }),
        cleanup: () => cleaned.push(number),
      };
    },
    getMetadata: async () => ({ info: { Title: " Lease " } }),
    getOutline: async () => [
      { title: "Rent", dest: "rent", items: [{ title: "Due", dest: [0], items: [] }] },
      { title: "Website", dest: null, items: [] },
    ],
    getDestination: async (id: string) => (id === "rent" ? [{ num: 7, gen: 0 }] : null),
    getPageIndex: async ({ num }: { num: number }) => num - 5,
  };
  const pdfjs = {
    getDocument: (options: object) => {
      asked.push(options as Record<string, unknown>);
      const error = fails();
      return { promise: error ? Promise.reject(error) : Promise.resolve(pdf), destroy };
    },
  } as unknown as PdfJs;
  return { pdfjs, tasks, asked, scales, cleaned, destroy };
}

const file = { url: "/lease.pdf" };
const live = () => new AbortController().signal;
const settle = () => new Promise((resolve) => setTimeout(resolve));

function sheet() {
  const canvas = document.createElement("canvas");
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage } as never);
  return { canvas, drawImage };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("load", () => {
  it("gives the pages at 96 pixels to the inch, the title and the outline", async () => {
    const { pdfjs, asked } = stub({});
    const source = createPdfSource(pdfjs, file, { cMapUrl: "/cmaps/" });
    expect(asked).toEqual([]);
    const { pages, title, outline } = await source.load(live());
    // The second can't be read, and gets the size of the others.
    expect(pages).toEqual([1, 2, 3].map(() => ({ width: 800, height: 1200 })));
    expect(title).toBe("Lease");
    expect(outline).toEqual([
      { title: "Rent", page: 3, children: [{ title: "Due", page: 1, children: [] }] },
      { title: "Website", page: null, children: [] },
    ]);
    expect(asked).toEqual([{ url: "/lease.pdf", cMapUrl: "/cmaps/", isEvalSupported: false }]);
  });

  it("hands over a copy of the bytes each time, with the password", async () => {
    const { pdfjs, asked } = stub({});
    const data = new Uint8Array([1, 2, 3]);
    const source = createPdfSource(pdfjs, { data });
    await source.load(live());
    await source.load(live(), "rose");
    expect(asked.map((one) => one.data)).toEqual([data, data]);
    expect(asked[0]?.data).not.toBe(data);
    expect(asked[1]?.data).not.toBe(asked[0]?.data);
    expect(asked[1]?.password).toBe("rose");
    const blob = createPdfSource(pdfjs, { data: new Blob(["ab"]) });
    await blob.load(live());
    expect(asked[2]?.data).toEqual(new Uint8Array([97, 98]));
  });

  it.each([
    ["password", named("PasswordException", { code: 1 })],
    ["broken", named("InvalidPDFException")],
    ["not-found", named("MissingPDFException")],
    ["not-found", named("ResponseException", { status: 403 })],
    ["not-found", named("UnknownErrorException", { message: "Failed to fetch" })],
    ["broken", named("UnknownErrorException", { message: "Bad cross-reference" })],
  ])("says %s", async (reason, error) => {
    const { pdfjs, destroy } = stub({ fails: () => error });
    const loading = createPdfSource(pdfjs, file).load(live());
    await expect(loading).rejects.toMatchObject({ name: "DocumentSourceError", reason });
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("tells a site that forbids reading from one that doesn't answer", async () => {
    const { pdfjs } = stub({
      fails: () => named("UnknownErrorException", { message: "Failed to fetch" }),
    });
    const load = () => createPdfSource(pdfjs, { url: "https://files.test/a.pdf" }).load(live());
    vi.stubGlobal("fetch", async () => new Response());
    await expect(load()).rejects.toMatchObject({ reason: "cross-origin" });
    vi.stubGlobal("fetch", async () => Promise.reject(new TypeError("Failed to fetch")));
    await expect(load()).rejects.toMatchObject({ reason: "not-found" });
  });

  it("ends with the signal's reason, and frees what it had", async () => {
    const { pdfjs, destroy } = stub({});
    const leaving = new AbortController();
    const loading = createPdfSource(pdfjs, file).load(leaving.signal);
    leaving.abort();
    await expect(loading).rejects.toMatchObject({ name: "AbortError" });
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("works again after destroy, as in StrictMode", async () => {
    const { pdfjs, destroy, tasks } = stub({});
    const source = createPdfSource(pdfjs, file);
    const first = source.load(live());
    source.destroy();
    const second = source.load(live());
    await expect(first).rejects.toMatchObject({ name: "AbortError" });
    expect((await second).pages).toHaveLength(3);
    expect(destroy).toHaveBeenCalledTimes(1);
    const { canvas } = sheet();
    source.draw(0, canvas, 1, live());
    await settle();
    expect(tasks).toHaveLength(1);
  });
});

describe("draw", () => {
  async function loaded(options: Parameters<typeof stub>[0] = {}) {
    const made = stub(options);
    const source = createPdfSource(made.pdfjs, file);
    await source.load(live());
    return { ...made, source, ...sheet() };
  }

  it("draws at the screen's density, and no more pixels than a phone can", async () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const { source, canvas, scales, tasks } = await loaded();
    const drawing = source.draw(0, canvas, 1.5, live());
    await settle();
    // 1.5 times as large, 96 of 72 points, two pixels for each.
    expect(scales[0]).toBeCloseTo(4);
    expect([canvas.width, canvas.height]).toEqual([2400, 3600]);
    tasks[0]?.finish();
    await drawing;
    source.draw(0, canvas, 9, live());
    await settle();
    expect(600 * 900 * (scales[1] ?? 0) ** 2).toBeCloseTo(16_000_000, -2);
  });

  it("keeps the old picture until the new one is ready", async () => {
    const { source, canvas, drawImage, tasks } = await loaded();
    const first = source.draw(0, canvas, 1, live());
    await settle();
    tasks[0]?.finish();
    await first;
    expect(drawImage).not.toHaveBeenCalled();
    const second = source.draw(0, canvas, 2, live());
    await settle();
    expect(canvas.width).toBe(800);
    tasks[1]?.finish();
    await second;
    expect(canvas.width).toBe(1600);
    expect(drawImage).toHaveBeenCalledTimes(1);
  });

  it("cancels without an error: by the signal, by a new drawing and by destroy", async () => {
    const { source, canvas, tasks, destroy } = await loaded();
    const leaving = new AbortController();
    const first = source.draw(0, canvas, 1, leaving.signal);
    await settle();
    leaving.abort();
    await expect(first).resolves.toBeUndefined();

    const second = source.draw(0, canvas, 1, live());
    await settle();
    const third = source.draw(0, canvas, 2, live());
    await expect(second).resolves.toBeUndefined();
    await settle();
    expect(tasks.map(({ cancel }) => cancel.mock.calls.length)).toEqual([1, 1, 0]);

    source.destroy();
    await expect(third).resolves.toBeUndefined();
    expect(destroy).toHaveBeenCalledTimes(1);
    await expect(source.draw(0, canvas, 1, live())).resolves.toBeUndefined();
    expect(tasks).toHaveLength(3);
  });

  it("names a page that can't be drawn", async () => {
    const { source, canvas, tasks } = await loaded();
    const drawing = source.draw(0, canvas, 1, live());
    await settle();
    tasks[0]?.fail(new Error("Bad image"));
    await expect(drawing).rejects.toMatchObject({ reason: "broken" });
  });

  it("lets go of pages that were drawn long ago", async () => {
    const { source, canvas, tasks, cleaned } = await loaded({ pages: 12 });
    for (const [at, index] of [0, 2, 3, 0, 4, 5, 6, 7, 8, 9].entries()) {
      const drawing = source.draw(index, canvas, 1, live());
      await settle();
      tasks[at]?.finish();
      await drawing;
    }
    await settle();
    expect(cleaned).toEqual([3]);
  });
});

describe("text", () => {
  it("gives the words with their boxes, in the file's order", async () => {
    const { pdfjs } = stub({
      items: [
        { type: "beginMarkedContent" },
        { str: "Rent", transform: [12, 0, 0, 12, 60, 840], width: 30, hasEOL: false },
        { str: "", transform: [12, 0, 0, 12, 90, 840], width: 0, hasEOL: true },
        // Turned by a quarter, it reads upwards.
        { str: "Draft", transform: [0, 12, -12, 0, 60, 300], width: 45, hasEOL: false },
      ],
    });
    const source = createPdfSource(pdfjs, file);
    expect(await source.text?.(0)).toEqual([]);
    await source.load(live());
    const [rent, draft] = (await source.text?.(0)) ?? [];
    expect(rent?.text).toBe("Rent\n");
    // 840 points from below are 80 pixels from above.
    expect(rent).toMatchObject({ x: 80, width: 40, height: 16 });
    expect(rent?.y).toBeCloseTo(80 - 12.8);
    expect(draft).toMatchObject({ width: 16, height: 60 });
    expect(draft?.x).toBeCloseTo(80 - 12.8);
    expect(draft?.y).toBeCloseTo(800 - 60);
  });
});
