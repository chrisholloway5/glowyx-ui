/** What the page has to know of another one. */
export interface PageLink {
  title: string;
  href: string;
  description?: string;
}

/** How many letters of a name are worth reading. */
const LONGEST = 120;
/** From here on two names are surely meant to be the same. */
const SURE = 0.72;

/** The path of an address, also of a whole one from a sitemap. Half an escape, "%E0%A4%A", stays as it is. */
function pathOf(address: string): string {
  const [path = ""] = address.replace(/^https?:\/\/[^/?#]*/i, "").split(/[?#]/);
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

/**
 * An address without what stands after it, as people read it. A sign that can't be seen could turn the text
 * around, or hide a part of it, so it is shown as "%E2%80%AE". Persian and Hindi words need two of them.
 */
export const readable = (address: string) =>
  pathOf(address).replace(/(?![\u200c\u200d])[\p{Cc}\p{Cf}]/gu, encodeURIComponent);

const placeOf = (address: string) => pathOf(address).normalize().replace(/\/$/, "");
/** Whether two addresses are the same one, with or without a slash at the end. */
export const isSame = (a: string, b: string) => placeOf(a) === placeOf(b);

/** The names in an address, in small letters without accents: "/Guides/Prix_été.html" gives guides and prix-ete. */
const namesIn = (address: string): string[] =>
  pathOf(address)
    .toLowerCase()
    .normalize("NFD")
    // Accents alone: the vowels of Hindi and Thai are marks as well, and make another word.
    .replace(/[\u0300-\u036f]/g, "")
    .split("/")
    .map((name) =>
      name
        .replace(/\.(?:html?|php|aspx?|md)$/, "")
        .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "")
        .slice(0, LONGEST),
    )
    .filter((name) => name && name !== "index");

/** How many letters have to change to make one word of the other. Two that changed places are less than one. */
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
        cost = Math.min(cost, (before[j - 2] ?? 0) + 0.7);
      row.push(cost);
    }
    before = last;
    last = row;
  }
  return last[b.length] ?? 0;
}

/**
 * How like a word is to another that may be the same with a slip of the pen, and 0 for another word. In a short
 * one a letter may be missing, but not be another: "faq" is "faqs", and "css" isn't "cms".
 */
function slip(a: string, b: string): number {
  if (a === b) return 1;
  const longest = Math.max(a.length, b.length);
  const missing = Math.abs(a.length - b.length);
  if (missing > 1 && missing >= longest / 4) return 0;
  const changed = distance(a, b);
  const like = 1 - changed / longest;
  return like > 0.75 || (changed === 1 && missing === 1) ? like : 0;
}

/** From 0 to 1, how much of two names is the same words, in whatever order. */
function likeness(a: string, b: string): number {
  if (a === b) return 1;
  // A link that was cut off in a mail.
  const cut = a.length > 5 && b.startsWith(a) ? 0.8 : 0;
  const theirs = b.split("-");
  let shared = 0;
  const share = (word: string, other: string, like: number) => {
    shared += (word.length + other.length) * like;
  };
  const left = a
    .split("-")
    .filter((word) => {
      const at = theirs.indexOf(word);
      if (at >= 0) share(word, theirs.splice(at, 1)[0] ?? "", 1);
      return at < 0;
    })
    .filter((word) => {
      const at = theirs.findIndex((other) => slip(word, other) > 0);
      const other = at < 0 ? "" : (theirs.splice(at, 1)[0] ?? "");
      if (other) share(word, other, slip(word, other));
      return !other;
    });
  if (left.length > 0 && theirs.length > 0) {
    // Each has a word that the other lacks, so they are two pages: "-with-react" and "-with-vue", "sign-in" and
    // "sign-up". Unless only the signs between the words are missing.
    const [mine, others] = [left.join(""), theirs.join("")];
    const like = slip(mine, others);
    if (!like) return cut;
    share(mine, others, like);
  }
  return Math.max(cut, shared / a.concat(b).replaceAll("-", "").length);
}

const numbersIn = (text: string) => text.match(/\d+/g) ?? [];
const lacks = (some: readonly string[], others: readonly string[]) =>
  some.some((one) => !others.includes(one));

/** How surely an address means a page: from 0 to about 1, which is one that only moved to another folder. */
function score(asked: readonly string[], page: readonly string[]): number {
  const [a, b] = [asked.at(-1), page.at(-1)];
  if (!a || !b) return 0;
  const [folders, theirs] = [asked.slice(0, -1), page.slice(0, -1)];
  // The year before, or the next version, is another page.
  const [mine, its] = [numbersIn(a), numbersIn(b)];
  if (mine.length > 0 && its.length > 0 && mine.join(" ") !== its.join(" ")) return 0;
  const [years, itsYears] = [folders, theirs].map((names) => numbersIn(names.join("/")));
  if (years && itsYears && lacks(years, itsYears) && lacks(itsYears, years)) return 0;
  const like = likeness(a, b);
  if (like <= 0.5) return 0;
  const sameFolder =
    folders.length === theirs.length &&
    folders.every((name, at) => likeness(name, theirs[at] ?? "") >= SURE);
  // The same folder speaks for a page. Another one only puts it behind those that are as like.
  if (!sameFolder) return like - 0.02;
  return folders.length > 0 ? like + 0.1 : like;
}

/** Up to three pages that an address surely meant, the nearest first. None is better than a wrong one. */
export function closestPages<Page extends PageLink>(
  address: string,
  pages: readonly Page[],
): readonly Page[] {
  const asked = namesIn(address);
  if (asked.length === 0) return [];
  const found = pages
    .map((page) => ({ page, worth: score(asked, namesIn(page.href)) }))
    .filter(({ worth }) => worth >= SURE)
    .sort((a, b) => b.worth - a.worth);
  // The one that isn't there can stand in the list all the same, and another one twice.
  const seen = new Set([placeOf(address)]);
  const near = found.filter(({ page }) => {
    const place = placeOf(page.href);
    return !seen.has(place) && seen.add(place);
  });
  const [best, , , fourth] = near;
  // It is like so many that it means none of them: "/products/cotton-shi", with a page for each shirt.
  if (!best || best.worth === fourth?.worth) return [];
  return near
    .filter(({ worth }) => worth > best.worth - 0.09)
    .slice(0, 3)
    .map(({ page }) => page);
}
