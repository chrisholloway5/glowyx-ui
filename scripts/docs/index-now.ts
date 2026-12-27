/**
 * Tells search engines which pages are new or have changed, by IndexNow. Bing, Yandex, Seznam and Naver
 * take part, and Google doesn't: it reads the sitemap. It runs after the site has gone online, and reads
 * the sitemap that is there.
 *   node scripts/docs/index-now.ts          what changed yesterday or today
 *   node scripts/docs/index-now.ts --all    every page
 * It uses nothing but Node, so it needs no npm ci.
 */
import { pathToFileURL } from "node:url";
import { INDEX_NOW_KEY, SITE_URL } from "../../apps/docs/src/content/site.ts";

/** The addresses in a sitemap that changed on a day (YYYY-MM-DD) or later. One without a day counts as changed. */
export function changedSince(sitemap: string, day = ""): string[] {
  const pages = [
    ...sitemap.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g),
  ].map(([, url = "", changed]) => ({ url, changed }));
  if (pages.length === 0) throw new Error("The sitemap has no addresses");
  const strange = pages.find(({ url }) => !url.startsWith(`${SITE_URL}/`));
  if (strange) throw new Error(`The sitemap has an address of another site: ${strange.url}`);
  return pages.filter(({ changed }) => !changed || changed >= day).map(({ url }) => url);
}

/** Sends up to 10,000 addresses, which is what one request may hold. Gives the answer's status. */
export async function sendAddresses(urlList: readonly string[], ask: typeof fetch = fetch) {
  const response = await ask("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE_URL).host,
      key: INDEX_NOW_KEY,
      keyLocation: `${SITE_URL}/${INDEX_NOW_KEY}.txt`,
      urlList,
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok)
    throw new Error(`IndexNow answered ${response.status}: ${await response.text()}`);
  return response.status;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    const map = await fetch(`${SITE_URL}/sitemap.xml?at=${Date.now()}`, {
      signal: AbortSignal.timeout(30_000),
    });
    if (!map.ok) throw new Error(`The sitemap answered ${map.status}`);
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const changed = changedSince(await map.text(), process.argv.includes("--all") ? "" : yesterday);
    const status = await sendAddresses(changed);
    console.log(`IndexNow took ${changed.length} addresses (${status})`);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
