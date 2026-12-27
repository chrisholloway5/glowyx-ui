/**
 * What stands at an address of its own. GitHub Pages holds 1 GB at one address, so a part of the site can
 * live in another repository, below a subdomain. Without an address set, everything stands at ours.
 *
 * Plain Node reads this file too, and client files do, so it holds nothing else. How the files get there:
 * scripts/docs/other-addresses.ts and docs/addresses.md.
 */

/** By name, which is also the end of the folder that its files are built into: apps/docs/out-live. */
export const addresses = {
  /** "https://live.glowyx-ui.com", from the variable LIVE_URL of the repository. */
  live: process.env.NEXT_PUBLIC_LIVE_URL ?? "",
} as const;

export type AddressName = keyof typeof addresses;

/**
 * The parts that go there. An address that people type into a tool stays with us whatever it weighs, since a
 * page can lead on and a file can't: the registry, the archives, the Markdown.
 */
const parts: readonly { paths: RegExp; at: AddressName }[] = [
  // Each whole template is a site of its own. Its page in the docs stays, and so does its archive.
  { paths: /^\/templates\/[^/]+\//, at: "live" },
  // Only pages of ours fetch these.
  { paths: /^\/fonts\//, at: "live" },
  { paths: /^\/code\//, at: "live" },
  { paths: /^\/icons\/.+\.json$/, at: "live" },
];

/** The name of the other address that a path stands at, or nothing where it is ours. */
export function placeOf(path: string): AddressName | undefined {
  const at = parts.find(({ paths }) => paths.test(path))?.at;
  return at && addresses[at] ? at : undefined;
}

/** What goes before a path that stands elsewhere: "https://live.glowyx-ui.com", or "" where it is ours. */
export function elsewhere(path: string): string {
  const at = placeOf(path);
  return at ? addresses[at] : "";
}
