import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { fingerprints, liveProblems, readExpected, watched } from "./check-live.ts";

const site = "https://example.com/glowyx-ui";
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const expected = Object.fromEntries(watched.map((path) => [path, hash(`new ${path}`)]));

/** A site that answers a file as told, by the number of times it was asked before. */
function live(answers: Readonly<Record<string, (times: number) => Response>>) {
  const asked = new Map<string, number>();
  const addresses: string[] = [];
  const wait = vi.fn(async () => {});
  const ask = async (input: string | URL | Request) => {
    const address = String(input);
    addresses.push(address);
    const path = new URL(address).pathname
      .replace("/glowyx-ui/", "")
      .replace(/(^|\/)$/, "$1index.html");
    const times = asked.get(path) ?? 0;
    asked.set(path, times + 1);
    return answers[path]?.(times) ?? new Response(`new ${path}`);
  };
  return { asked, addresses, wait, look: () => liveProblems(site, expected, { fetch: ask, wait }) };
}

describe("liveProblems", () => {
  it("finds nothing wrong with the new site, and waits for nothing", async () => {
    const { look, wait, addresses } = live({});
    expect(await look()).toEqual([]);
    expect(wait).not.toHaveBeenCalled();
    expect(addresses[0]).toBe(`${site}/?deployed=${expected["index.html"]?.slice(0, 8)}`);
  });

  it("waits until the new site is there", async () => {
    const { look, wait, asked } = live({
      "index.html": (times) => new Response(times < 2 ? "old" : "new index.html"),
    });
    expect(await look()).toEqual([]);
    expect(wait).toHaveBeenCalledTimes(2);
    expect(asked.get("index.html")).toBe(3);
    // What was right isn't asked again.
    expect(asked.get("sitemap.xml")).toBe(1);
  });

  it("says after five minutes what is still wrong", async () => {
    const { look, wait } = live({
      "docs/components/dialog/index.html": () => new Response("old"),
      "sitemap.xml": () => new Response("", { status: 404 }),
      "r/button.json": () => {
        throw new Error("no route");
      },
    });
    expect(await look()).toEqual([
      "docs/components/dialog/ is still the old one after 5 minutes",
      "sitemap.xml answers 404 after 5 minutes",
      "r/button.json can't be reached: no route",
    ]);
    expect(wait).toHaveBeenCalledTimes(30);
    expect(wait).toHaveBeenCalledWith(10_000);
  });
});

it("notes the files of an export, and misses none", async () => {
  const out = await mkdtemp(join(tmpdir(), "glowyx-live-"));
  try {
    for (const path of watched) {
      await mkdir(join(out, path, ".."), { recursive: true });
      await writeFile(join(out, path), `new ${path}`);
    }
    expect(await fingerprints(out)).toEqual(expected);
    await rm(join(out, "sitemap.xml"));
    await expect(fingerprints(out)).rejects.toThrow("sitemap.xml");
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});

it("takes nothing for the fingerprints that aren't there", () => {
  expect(readExpected(JSON.stringify(expected))).toEqual(expected);
  for (const text of [undefined, "", "null", "{}", '{"index.html":"a"}']) {
    expect(() => readExpected(text)).toThrow("EXPECTED has no fingerprints");
  }
});
