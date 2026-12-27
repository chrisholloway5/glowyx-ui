// @vitest-environment jsdom
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dataIn, dataOnce, fetchesData, sumOf, withoutData } from "./data-once.ts";

const data = '1:"$Sreact.fragment"\n0:{"P":null,"c":["","größe",""]}\n';
const push = (part: unknown) =>
  `<script>self.__next_f.push(${JSON.stringify(part).replaceAll("<", "\\u003c")})</script>`;
/** A page as Next.js writes it, with its data in two parts. */
const pageWith = (text: string) =>
  `<!DOCTYPE html><html><head><title>A</title><script>theme()</script></head><body><h1>A</h1>${[
    '<script src="/_next/a.js" async=""></script>',
    "<script>(self.__next_f=self.__next_f||[]).push([0])</script>",
    push([1, text.slice(0, 9)]),
    push([1, text.slice(9)]),
  ].join("")}</body></html>`;

describe("the data in a page", () => {
  it("is put together from its parts, as index.txt has it", () => {
    const text = `${data}2:T1a,</script><b>\n`;
    expect(dataIn(pageWith(text))).toBe(text);
  });

  it("is nothing where there is none, or where a part of it isn't text", () => {
    expect(dataIn("<h1>A mail</h1>")).toBeUndefined();
    expect(dataIn(pageWith(data).replace("</body>", `${push([3, "AAE="])}</body>`))).toBe(
      undefined,
    );
  });

  it("goes, and what fetches it stands last in the head", () => {
    const html = withoutData(pageWith(data), data);
    expect(html).not.toContain("__next_f.push");
    expect(html).toMatch(/<script>theme\(\)<\/script><script>.+<\/script><\/head><body>/);
    expect(html).toContain('<h1>A</h1><script src="/_next/a.js" async=""></script></body></html>');
    expect(fetchesData(html)).toBe(true);
    expect(fetchesData(pageWith(data))).toBe(false);
  });
});

describe("dataOnce", () => {
  let out: string;
  beforeEach(async () => {
    out = await mkdtemp(join(tmpdir(), "glowyx-data-"));
  });
  afterEach(() => rm(out, { recursive: true, force: true }));

  async function put(path: string, body: string): Promise<void> {
    await mkdir(join(out, path, ".."), { recursive: true });
    await writeFile(join(out, path), body);
  }
  const read = (path: string) => readFile(join(out, path), "utf8");

  it("lightens each page that has its data beside it, once", async () => {
    await put("index.html", pageWith(data));
    await put("index.txt", data);
    await put("docs/a/index.html", pageWith(`${data}3:"a"`));
    await put("docs/a/index.txt", `${data}3:"a"`);
    const first = await dataOnce(out);
    expect(first).toMatchObject({ pages: 2, apart: [] });
    expect(await read("docs/a/index.html")).toBe(
      withoutData(pageWith(`${data}3:"a"`), `${data}3:"a"`),
    );
    expect(await read("index.txt")).toBe(data);
    expect(await dataOnce(out)).toEqual({ pages: 0, bytes: 0, apart: [] });
  });

  it("leaves a page alone that has nothing beside it, such as the one for a wrong address", async () => {
    await put("404.html", pageWith(data));
    await put("404/index.html", pageWith(data));
    expect(await dataOnce(out)).toEqual({ pages: 0, bytes: 0, apart: [] });
    expect(await read("404/index.html")).toBe(pageWith(data));
  });

  it("names a page whose two copies differ, and leaves it as it is", async () => {
    await put("docs/index.html", pageWith(data));
    await put("docs/index.txt", `${data}4:null`);
    expect(await dataOnce(out)).toEqual({ pages: 0, bytes: 0, apart: ["docs/index.html"] });
    expect(await read("docs/index.html")).toBe(pageWith(data));
  });
});

describe("a page that wakes up", () => {
  type Global = { __next_s?: unknown; __next_f?: unknown };
  const global = globalThis as Global;
  /** What Next.js itself starts a page with. It begins with `hydrate` once it has been through `__next_s`. */
  const { appBootstrap } = createRequire(import.meta.url)("next/dist/client/app-bootstrap.js") as {
    appBootstrap(hydrate: () => void): void;
  };
  const hydrate = vi.fn();
  const reload = vi.fn();
  const ask = vi.fn<(address: string, how: { cache: string }) => Promise<Response>>();

  /** Runs what the page has in its head, and then Next.js. `come`: how somebody came to the page. */
  function open(come = "navigate") {
    const html = withoutData(pageWith(data), data);
    const [code = ""] = html
      .slice(html.lastIndexOf("<script>", html.indexOf("</head>")) + 8)
      .split("</script>");
    expect(code).toContain("__next_s");
    new Function("self", "fetch", "location", "performance", code)(
      globalThis,
      ask,
      { reload },
      { getEntriesByType: () => [{ type: come }] },
    );
    appBootstrap(hydrate);
  }
  const settle = () => new Promise((done) => setTimeout(done, 20));

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    ask.mockReset();
    delete global.__next_s;
    delete global.__next_f;
  });

  it("begins when its data has come, and finds it where Next.js puts it", async () => {
    let come: (answer: Response) => void = () => {};
    ask.mockReturnValueOnce(new Promise((done) => (come = done)));
    open();
    await settle();
    expect(hydrate).not.toHaveBeenCalled();
    come(new Response(data));
    await vi.waitFor(() => expect(hydrate).toHaveBeenCalledOnce());
    expect(global.__next_f).toEqual([[0], [1, data]]);
    expect(ask.mock.calls).toEqual([[`index.txt?${sumOf(data)}`, { cache: "force-cache" }]]);
  });

  it("asks once more past what the browser has kept", async () => {
    ask.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(new Response(data));
    open();
    await vi.waitFor(() => expect(hydrate).toHaveBeenCalledOnce());
    expect(ask.mock.calls.map(([, { cache }]) => cache)).toEqual(["force-cache", "reload"]);
  });

  it("is loaded anew when the site was put online in between, but not twice", async () => {
    ask.mockImplementation(async () => new Response(`${data}5:null`));
    open();
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce());
    open("reload");
    await settle();
    expect(reload).toHaveBeenCalledOnce();
    expect(hydrate).not.toHaveBeenCalled();
  });

  it("stays as it is to read when its data can't be had", async () => {
    ask.mockImplementation(async () => new Response("Not found", { status: 404 }));
    open();
    await settle();
    expect(ask).toHaveBeenCalledTimes(2);
    expect(reload).not.toHaveBeenCalled();
    expect(hydrate).not.toHaveBeenCalled();
  });
});
