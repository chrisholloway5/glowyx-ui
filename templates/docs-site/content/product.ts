/**
 * What the whole site takes from here, also its scripts in the browser: the name, the address and the versions.
 * What you change here changes everywhere.
 */

/** The name of what the handbook is about. */
export const name = "Nibfarer";

/** Where the handbook stands on the web: for the sitemap, and for links that people share. */
export const url = "https://nibfarer.example";

export const email = "handbook@nibfarer.example";

/** Of the pictures beside a shared link, and of the bar around the page on a phone. White words stand on it. */
export const colour = "#0b6b4f";

/**
 * True for as long as the product and its handbook are the invented ones that came with this site: the foot of
 * every page says so. Make it false when all of it is yours.
 */
export const isSample: boolean = true;

export interface Version {
  /** Its folder in content/handbook/, and for an older one its place in the address: /docs/2/start/first-plot. */
  id: string;
  /** What people call it. */
  name: string;
  /** What the menu says below its name. */
  note: string;
}

/** The newest first: its pages have the short addresses, /docs/start/first-plot. */
export const versions = [
  { id: "3", name: "3.2", note: "Current" },
  { id: "2", name: "2.8", note: "Mended until June 2027" },
] as const satisfies readonly [Version, ...Version[]];

export type VersionId = (typeof versions)[number]["id"];
export const newest = versions[0];

/** Set when the site stands below a path, such as "/handbook". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The address of a path on this site. */
export const addressOf = (path: `/${string}`) => `${base}${path}`;

/** What stands before the address of every sheet of a version. */
export const folderOf = (version: VersionId): `/${string}` =>
  version === newest.id ? "/docs" : `/docs/${version}`;

/** What is new, for feed readers: app/changelog/feed.xml/ writes it. */
export const newsFeed = addressOf("/changelog/feed.xml");

/** The words of a version for its search: app/search/ writes it when the site is built. */
export const indexOf = (version: VersionId) => addressOf(`/search/${version}.json`);
