import { readRepo } from "./repo.ts";

/**
 * The site goes online from `main`, so between two releases it shows pieces that npm doesn't have
 * yet. The deploy asks npm and leaves the answer in NPM_VERSION and NPM_EXPORTS ("./button ./dock").
 * Without them, on a contributor's machine, everything counts as published.
 */
export function onNpm(id: string): boolean {
  const paths = process.env.NPM_EXPORTS;
  return !paths || paths.split(" ").includes(`./${id}`);
}

/** The sentence on the page of a piece that npm doesn't have. */
export const notOnNpm = (title: string) =>
  `${title} isn't in the version on npm yet. It comes with the next one. Until then, copy the source.`;

/** The version of the package that people get from npm today. */
export function npmVersion(): string {
  if (process.env.NPM_VERSION) return process.env.NPM_VERSION;
  const { version } = JSON.parse(readRepo("packages/ui/package.json")) as { version: string };
  return version;
}
