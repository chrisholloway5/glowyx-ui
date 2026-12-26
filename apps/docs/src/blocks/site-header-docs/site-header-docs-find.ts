import { matchScore } from "glowyx-ui";
import type { SearchEntry } from "./site-header-docs-data";

/** Small letters without accents, so that "Resume" finds "Résumé". */
const simple = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** How much it counts where a word stands: at the start of a word is better than in the middle of one. */
function weigh(text: string | undefined, word: string, much: number): number {
  const all = text ? simple(text) : "";
  if (!all.includes(word)) return 0;
  if (all.startsWith(word)) return much + 1;
  const pattern = word.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
  return new RegExp(`[^\\p{L}\\p{N}]${pattern}`, "u").test(all) ? much : much / 4;
}

/** The entries that have every word, the best first. Without any, those whose titles come near. */
export function findPages(entries: readonly SearchEntry[], query: string, most = 30) {
  const words = simple(query).split(/\s+/).filter(Boolean);
  // Before somebody types: the pages, in their order.
  if (words.length === 0) {
    return { found: entries.filter(({ heading }) => !heading).slice(0, most), isGuess: false };
  }
  const best = (score: (entry: SearchEntry) => number) =>
    entries
      .map((entry) => ({ entry, score: score(entry) }))
      .filter((each) => each.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, most)
      .map(({ entry }) => entry);
  const found = best((entry) => {
    const scores = words.map((word) =>
      Math.max(
        // A page stands before its own headings, but not before a heading with the word.
        weigh(entry.title, word, entry.heading ? 6 : 12),
        weigh(entry.heading, word, 10),
        weigh(entry.trail, word, 2),
        weigh(entry.text, word, 3),
      ),
    );
    return scores.includes(0) ? 0 : scores.reduce((sum, score) => sum + score, 0);
  });
  if (found.length > 0) return { found, isGuess: false };
  const near = best(({ title, heading }) => matchScore(heading ?? title, query)?.score ?? 0);
  return { found: near.slice(0, 5), isGuess: near.length > 0 };
}
