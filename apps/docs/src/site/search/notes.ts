import { type NotHere, notHere } from "../../content/not-here";
import { normalise } from "./fit";
import { type Hit, type HitGroup, type Library, rank } from "./rank";

/** From this score on, a name of ours is what was typed. */
const A_NAME = 70;
/** The title itself was typed. */
const THE_TITLE = 98;

/**
 * What we don't have, by a name people give it. Nothing as soon as a piece goes by that name, which a
 * heading or a prop on its page is not.
 */
export function missing(groups: readonly HitGroup[], query: string): NotHere | undefined {
  const typed = normalise(query);
  const found = notHere.find(({ names }) => names.includes(typed));
  const has = groups.some(
    ({ folder, hits }) =>
      (folder === "components" || folder === "blocks" || folder === "templates") &&
      hits.some(({ score, section }) => score >= A_NAME && !section),
  );
  return has ? undefined : found;
}

/**
 * For "button onclick": the page whose title one end of it is, and the words that aren't on that page.
 * Nothing when the whole is the name of something, or that page has an answer.
 */
export function halfFound(
  library: Library,
  groups: readonly HitGroup[],
  query: string,
): { hit: Hit; rest: string } | undefined {
  const top = groups[0]?.hits[0];
  if (top && !top.section) return;
  const words = query.trim().split(/\s+/);
  for (let n = words.length - 1; n > 0; n -= 1) {
    for (const [name, rest] of [
      [words.slice(0, n), words.slice(n)],
      [words.slice(-n), words.slice(0, -n)],
    ] as const) {
      const { components = [], hooks = [] } = library.rows;
      const hit = rank({ rows: { components, hooks } }, name.join(" "))[0]?.hits[0];
      if (!hit || hit.score < THE_TITLE) continue;
      const answers = groups.some(({ hits }) => hits.some(({ row }) => row === hit.row));
      return answers ? undefined : { hit, rest: rest.join(" ") };
    }
  }
}

/** The name of a CSS variable, as people take it out of their code: "--primary" or "var(--primary)". */
const variableIn = (query: string) => /^(?:var\(\s*)?(--[\w-]*\w)/.exec(query.trim())?.[1];

/** One line over the results, with a link, where they don't tell the whole. */
export function noteOn(
  library: Library,
  groups: readonly HitGroup[],
  query: string,
): { text: string; href: string; link: string } | undefined {
  const variable = variableIn(query);
  if (variable)
    return {
      text: "The CSS variables have a page with a search of its own.",
      href: `/docs/variables/?q=${encodeURIComponent(variable)}`,
      link: `Find ${variable} there`,
    };
  const lack = missing(groups, query);
  if (lack) return { text: lack.note, href: lack.href, link: `Go to ${lack.title}` };
  // Without the props nobody can say that something isn't among them.
  const half = library.parts && halfFound(library, groups, query);
  if (!half) return;
  const [id, title] = half.hit.row;
  const hasProps = library.parts?.[id]?.[0].includes("p");
  return {
    text: `“${half.rest}” isn’t in ${title}’s own props. The page says what else it takes.`,
    href: `${half.hit.href}${hasProps ? "#props" : ""}`,
    link: hasProps ? `Go to ${title}’s props` : `Go to ${title}`,
  };
}
