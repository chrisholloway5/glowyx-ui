/** What the page has to know of another one. */
export interface PageLink {
  title: string;
  href: string;
  description?: string;
}

/** How many letters of an address are worth reading. */
const LONGEST = 120;
/** From here on two names are surely meant to be the same. */
const SURE = 0.72;

/** An address without what stands after it, as people read it. Half an escape, "%E0%A4%A", stays as it is. */
export function readable(address: string): string {
  const [path = ""] = address.split(/[?#]/);
  try {
    const plain = decodeURI(path);
    // Signs that can't be seen could turn the text around, or hide a part of it.
    return /\p{C}/u.test(plain) ? path : plain;
  } catch {
    return path;
  }
}

/** Whether two addresses are the same one, with or without a slash at the end. */
export const isSame = (a: string, b: string) =>
  readable(a).replace(/\/$/, "") === readable(b).replace(/\/$/, "");

/** The names in an address, in small letters without accents: "/Guides/Prix_été.html" gives guides and prix-ete. */
const namesIn = (address: string): string[] =>
  readable(address)
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split("/")
    .map((name) =>
      name
        .replace(/\.(?:html?|php|aspx?|md)$/, "")
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "")
        .slice(0, LONGEST),
    )
    .filter((name) => name && name !== "index");

/** How many letters have to change to make one word of the other. Two that changed places count as one. */
function distance(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, at) => at);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      let cost = Math.min(
        (last[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (last[j - 1] ?? 0) + (same ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        cost = Math.min(cost, (before[j - 2] ?? 0) + 1);
      row.push(cost);
    }
    before = last;
    last = row;
  }
  return last[b.length] ?? 0;
}

const likeness = (a: string, b: string) => 1 - distance(a, b) / Math.max(a.length, b.length, 1);

/** The share of letters in words that both have, in whatever order. */
function wordsInCommon(a: string, b: string): number {
  const theirs = b.split("-");
  let shared = 0;
  for (const word of a.split("-")) {
    const at = theirs.findIndex(
      (other) => other === word || (word.length > 3 && likeness(word, other) > 0.75),
    );
    if (at >= 0) shared += word.length + (theirs.splice(at, 1)[0]?.length ?? 0);
  }
  return shared / a.concat(b).replaceAll("-", "").length;
}

/** From 0, nothing in common, to 1 for a page that only moved to another folder. */
function score(asked: readonly string[], page: readonly string[]): number {
  const [a, b] = [asked.at(-1), page.at(-1)];
  if (!a || !b) return 0;
  if (a === b) return 1;
  // The year before, or the next version, is another page.
  const [mine, theirs] = [a, b].map((name) => name.replace(/\D+/g, " ").trim());
  if (mine && theirs && mine !== theirs) return 0;
  const best = Math.max(
    likeness(a, b),
    likeness(a.replaceAll("-", ""), b.replaceAll("-", "")),
    wordsInCommon(a, b),
    // A link that was cut off in a mail.
    a.length > 5 && b.startsWith(a) ? 0.8 : 0,
  );
  const sameFolder = asked.length > 1 && asked.at(-2) === page.at(-2);
  return best > 0.5 && sameFolder ? Math.min(1, best + 0.1) : best;
}

/** Up to three pages that an address surely meant, the nearest first. None is better than a wrong one. */
export function closestPages<Page extends PageLink>(
  address: string,
  pages: readonly Page[],
): readonly Page[] {
  const asked = namesIn(address);
  const found = pages
    // The one that isn't there can stand in the list all the same.
    .filter(({ href }) => !isSame(href, address))
    .map((page) => ({ page, worth: score(asked, namesIn(page.href)) }))
    .sort((a, b) => b.worth - a.worth);
  const best = found[0]?.worth ?? 0;
  return found
    .filter(({ worth }) => worth >= Math.max(SURE, best - 0.12))
    .slice(0, 3)
    .map(({ page }) => page);
}
