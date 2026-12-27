import { afterEach, describe, expect, it, vi } from "vitest";

const LIVE = "https://live.example.com";
/** The file as a build with this second address reads it. */
async function withLive(url: string | undefined) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_LIVE_URL", url);
  return {
    ...(await import("./addresses.ts")),
    ...(await import("../site/base-path.ts")),
  };
}
afterEach(() => vi.unstubAllEnvs());

const moved = [
  "/templates/shop/",
  "/templates/shop/pricing/",
  "/fonts/font-inter.css",
  "/fonts/font-inter/inter-latin.woff2",
  "/code/copied/components/ui/a.tsx.json",
  "/icons/names.json",
  "/icons/solid/time.json",
];
/** What people type into a tool or have saved as a file, and every page of the docs. */
const ours = [
  "/",
  "/templates/",
  "/templates/shop.zip",
  "/icons/icons-solid.zip",
  "/r/button.json",
  "/docs/fonts/font-inter/",
  "/docs/templates/shop/",
  "/blocks/shop-home/",
  "/themes/theme-sea.css",
  "/search/components.json",
  "/pictures/menu-light.webp",
  "/share/dialog.jpg",
  "/docs/components/button/index.md",
  "/llms.txt",
];

describe("without a second address", () => {
  it.each([undefined, ""])("leaves every path as it was (%j)", async (url) => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/glowyx-ui");
    const { elsewhere, placeOf, withBasePath } = await withLive(url);
    for (const path of [...moved, ...ours]) {
      expect(placeOf(path)).toBeUndefined();
      expect(elsewhere(path)).toBe("");
      expect(withBasePath(path)).toBe(`/glowyx-ui${path}`);
    }
  });
});

describe("with a second address", () => {
  it("sends there what only pages of ours fetch, and the live templates", async () => {
    const { placeOf, withBasePath } = await withLive(LIVE);
    for (const path of moved) {
      expect(placeOf(path)).toBe("live");
      expect(withBasePath(path)).toBe(`${LIVE}${path}`);
    }
  });

  it("keeps every address here that people may have given to a tool", async () => {
    const { placeOf, withBasePath } = await withLive(LIVE);
    for (const path of ours) {
      expect(placeOf(path), path).toBeUndefined();
      expect(withBasePath(path)).toBe(path);
    }
  });
});
