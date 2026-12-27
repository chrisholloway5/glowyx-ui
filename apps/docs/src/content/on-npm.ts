import { readRepo } from "./repo.ts";

/**
 * The site goes online from `main`, so between two releases it shows pieces that npm doesn't have
 * yet. The deploy, and the check of a pull request, ask npm and leave the answer in NPM_VERSION and
 * NPM_EXPORTS ("./button ./dock"). Without them, on a contributor's machine, everything counts as published.
 */
export function onNpm(id: string): boolean {
  const paths = process.env.NPM_EXPORTS;
  return !paths || paths.split(" ").includes(`./${id}`);
}

/** The version that keeps the package's name on npm until the first release. There is nothing in it. */
export const RESERVED = "0.0.0";

/** Whether the package is on npm at all. */
export const isReleased = () => process.env.NPM_VERSION !== RESERVED;

/** Whether a piece came after the version on npm. Before the first release that would be all of them. */
export const isNew = (id: string) => isReleased() && !onNpm(id);

/** The sentence on the page of a piece that npm doesn't have. */
export const notOnNpm = (title: string) =>
  isReleased()
    ? `The version on npm doesn't have ${title} yet. The next one will. Until then, copy the source.`
    : "The package isn't on npm yet. It will be with its first release. Until then, copy the source.";

/** The version of the package that people get from npm today. Before the first release, that release's. */
export function npmVersion(): string {
  if (process.env.NPM_VERSION && isReleased()) return process.env.NPM_VERSION;
  const { version } = JSON.parse(readRepo("packages/ui/package.json")) as { version: string };
  return version;
}
