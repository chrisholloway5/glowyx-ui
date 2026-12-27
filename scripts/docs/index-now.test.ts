import { describe, expect, it, vi } from "vitest";
import { INDEX_NOW_KEY, SITE_URL } from "../../apps/docs/src/content/site.ts";
import { changedSince, sendAddresses } from "./index-now.ts";

const map = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE_URL}/</loc></url>
<url><loc>${SITE_URL}/docs/vite/</loc><lastmod>2026-12-26</lastmod></url>
<url><loc>${SITE_URL}/docs/nextjs/</loc><lastmod>2026-12-24</lastmod></url>
</urlset>`;

describe("the addresses that search engines are told of", () => {
  it("are those that changed since a day, and the ones without a day", () => {
    expect(changedSince(map, "2026-12-25")).toEqual([`${SITE_URL}/`, `${SITE_URL}/docs/vite/`]);
    expect(changedSince(map)).toHaveLength(3);
  });

  it("stop with a word when there is no address, or one of another site", () => {
    expect(() => changedSince("<html>Not found</html>")).toThrow("The sitemap has no addresses");
    expect(() => changedSince(map.replaceAll(SITE_URL, "https://example.com"))).toThrow(
      "https://example.com/",
    );
  });

  it("go out with the key, whose file lies at the root", async () => {
    const ask = vi.fn(async (_url: string | URL | Request, _how?: RequestInit) => new Response());
    expect(await sendAddresses([`${SITE_URL}/docs/vite/`], ask)).toBe(200);
    const [url, how] = ask.mock.calls[0] ?? [];
    expect(url).toBe("https://api.indexnow.org/indexnow");
    expect(how?.method).toBe("POST");
    expect(JSON.parse(String(how?.body))).toEqual({
      host: new URL(SITE_URL).host,
      key: INDEX_NOW_KEY,
      keyLocation: `${SITE_URL}/${INDEX_NOW_KEY}.txt`,
      urlList: [`${SITE_URL}/docs/vite/`],
    });
  });

  it("say what came back when they aren't taken", async () => {
    const ask = async () => new Response("Key not valid", { status: 403 });
    await expect(sendAddresses([`${SITE_URL}/`], ask)).rejects.toThrow("403: Key not valid");
  });
});
