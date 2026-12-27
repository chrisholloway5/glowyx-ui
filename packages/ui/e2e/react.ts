/**
 * The React that the browser tests show their pages with: the newest, or 18 with REACT_18=1. The peer range
 * promises both, and .github/workflows/every-engine.yml tries the older one once a week.
 */
import { createRequire } from "node:module";
import type { Alias } from "vite";

const need = createRequire(import.meta.url);

/** The package that has React 18, next to the newest. */
export const react18: { version: string } = need("react-18");
// An update of the packages behind these names would leave React 18 untested, and nothing else would say so.
if (!react18.version.startsWith("18.")) {
  throw new Error(`react-18 is React ${react18.version}: package.json has to keep it at 18`);
}

/** Puts React 18 in the place of the newest, for the package and all it uses. */
export const toReact18: Alias[] = [
  { find: /^react(?=\/|$)/, replacement: "react-18" },
  { find: /^react-dom(?=\/|$)/, replacement: "react-dom-18" },
];

export const onReact18 = Boolean(process.env.REACT_18);

/** For `resolve.alias` of every page that a browser test builds from components. */
export const reactAlias: Alias[] = onReact18 ? toReact18 : [];

/** Stops a test whose page was built with another React than the one asked for, or with two. */
export function checkReact(script: string): void {
  const newest: { version: string } = need("react");
  const asked = onReact18 ? react18.version : newest.version;
  const found = new Set(
    [...script.matchAll(/version\s*=\s*["'](1[89]\.\d+\.\d+)["']/gi)].map(([, version]) => version),
  );
  if (found.size !== 1 || !found.has(asked)) {
    throw new Error(
      `This page needs React ${asked}, and has ${[...found].join(" and ") || "none"}`,
    );
  }
}
