import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SITE_URL } from "../../apps/docs/src/content/site.ts";
import { siteProblems } from "./deployed.ts";
import { foldersBeside, leadsTo, places, STAMP, splitOff } from "./other-addresses.ts";

const LIVE = "https://live.example.com";

describe("places", () => {
  it("has none when nothing is set", () => {
    expect(places("out", { live: "" })).toEqual([]);
  });

  it("gives each its folder beside the export", () => {
    expect(places("out", { live: LIVE })).toEqual([{ name: "live", url: LIVE, out: "out-live" }]);
    expect(places("out", { live: "http://127.0.0.1:4330" })).toHaveLength(1);
  });

  it.each(["live.example.com", "http://live.example.com", `${LIVE}/`, `${LIVE}/templates`])(
    "refuses %s, which would make broken links",
    (url) => {
      expect(() => places("out", { live: url })).toThrow(`NEXT_PUBLIC_LIVE_URL is ${url}`);
    },
  );

  it("refuses the site's own address, and a site below a path", () => {
    expect(() => places("out", { live: SITE_URL })).toThrow("the site's own address");
    expect(() => places("out", { live: LIVE }, "/glowyx-ui")).toThrow("DOCS_BASE_PATH");
  });
});

describe("splitOff", () => {
  let folder: string;
  let out: string;
  const at = (path: string) => (/^\/(?:templates\/[^/]+|fonts)\//.test(path) ? "live" : undefined);
  const split = (url = LIVE) => splitOff(out, places(out, { live: url }), at);
  const read = (path: string) => readFile(join(folder, path), "utf8");

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "glowyx-split-"));
    out = join(folder, "out");
    const link = `<a href="${LIVE}/templates/shop/">Shop</a><link rel="stylesheet" href="${LIVE}/fonts/a.css">`;
    await put("index.html", `<title>Home</title>${link}`);
    await put(
      "templates/shop/index.html",
      '<head><title>Shop</title></head><a href="/templates/shop/pricing/#all">Prices</a>',
    );
    await put(
      "templates/shop/pricing/index.html",
      '<head><title>Prices</title></head><h1 id="all">Prices</h1><script src="/templates/shop/_next/a.js"></script>',
    );
    await put("templates/shop/_next/a.js", "1");
    await put("templates/shop.zip", "PK");
    await put("fonts/a.css", "a");
  });
  afterEach(() => rm(folder, { recursive: true, force: true }));

  async function put(path: string, body: string): Promise<void> {
    await mkdir(join(out, path, ".."), { recursive: true });
    await writeFile(join(out, path), body);
  }

  it("changes nothing without another address, and takes away what an earlier build had put beside it", async () => {
    await mkdir(join(folder, "out-live"));
    await writeFile(join(folder, "out-live", STAMP), "old");
    const before = await readdir(out, { recursive: true });
    expect(await splitOff(out, [], at)).toEqual(new Map());
    expect(await readdir(out, { recursive: true })).toEqual(before);
    expect(foldersBeside(out)).toEqual([]);
  });

  it("moves the files, and leaves nothing behind but pages that lead on", async () => {
    expect(await split()).toEqual(new Map([["live", 4]]));
    const left = (await readdir(out, { recursive: true, withFileTypes: true }))
      .filter((entry) => entry.isFile())
      .map(({ name }) => name);
    expect(left.sort()).toEqual(["index.html", "index.html", "index.html", "shop.zip"]);
    expect(existsSync(join(out, "fonts"))).toBe(false);
    expect(await read("out/templates/shop/pricing/index.html")).toBe(
      leadsTo(`${LIVE}/templates/shop/pricing/`),
    );
    expect(await read("out-live/templates/shop/_next/a.js")).toBe("1");
    expect(foldersBeside(out)).toEqual([{ name: "live", out: `${out}-live` }]);
  });

  it("leads on with what followed an address, and without script too", () => {
    const page = leadsTo(`${LIVE}/templates/shop/`);
    expect(page).toContain(
      `location.replace("${LIVE}/templates/shop/"+location.search+location.hash)`,
    );
    expect(page).toContain(`<meta http-equiv="refresh" content="0;url=${LIVE}/templates/shop/">`);
    expect(page).toContain('<meta name="robots" content="noindex">');
  });

  it("gives the repository what GitHub Pages reads", async () => {
    await split();
    expect(await read("out-live/CNAME")).toBe("live.example.com\n");
    expect(await read("out-live/.nojekyll")).toBe("");
    for (const page of ["index.html", "404.html"])
      expect(await read(`out-live/${page}`)).toContain(`href="${SITE_URL}/docs/templates/"`);
    // On this machine there is no subdomain.
    await rm(join(folder, "out-live"), { recursive: true });
    await put("fonts/a.css", "a");
    await split("http://127.0.0.1:4330");
    expect(existsSync(join(folder, "out-live", "CNAME"))).toBe(false);
  });

  it("lets a template talk to the docs around it, last in its head", async () => {
    await split();
    const html = await read("out-live/templates/shop/index.html");
    expect(html).toMatch(/<title>Shop<\/title><script>.+<\/script><\/head>/s);
    expect(html).toContain(`)("${SITE_URL}")</script></head>`);
  });

  it("has the same stamp for the same files, and another for others", async () => {
    await split();
    const stamp = await read(`out-live/${STAMP}`);
    const again = async (css: string) => {
      await rm(out, { recursive: true });
      await put("fonts/a.css", css);
      await split();
      return read(`out-live/${STAMP}`);
    };
    const one = await again("a");
    expect(one).not.toBe(stamp);
    expect(await again("a")).toBe(one);
    expect(await again("b")).not.toBe(one);
  });

  it("makes two addresses whose links the check follows, from one to the other", async () => {
    await split();
    const others = places(out, { live: LIVE });
    const problems = () => siteProblems(out, { basePath: "", local: false }, undefined, others);
    expect(await problems()).toEqual([]);
    await rm(join(folder, "out-live", "fonts"), { recursive: true });
    await rm(join(folder, "out-live", "templates", "shop", "_next"), { recursive: true });
    expect(await problems()).toEqual([
      `index.html points to ${LIVE}/fonts/a.css, which isn't there`,
      `${LIVE}/templates/shop/pricing/index.html points to /templates/shop/_next/a.js, which isn't there`,
    ]);
    // Without the other address it is a stranger's.
    expect(await siteProblems(out, { basePath: "", local: false })).toContain(
      `index.html loads ${LIVE}/fonts/a.css from another host`,
    );
  });
});
