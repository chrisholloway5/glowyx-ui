/** Where the site and the repository are. Nothing else, so that client files and plain Node read it alike. */
export const SITE_URL = "https://glowyx-ui.com";
/** The copy registry: `${REGISTRY_URL}/button.json`. */
export const REGISTRY_URL = `${SITE_URL}/r`;
export const GITHUB_URL = "https://github.com/chrisholloway5/glowyx-ui";
export const WIKI_URL = `${GITHUB_URL}/wiki`;
/** A file on GitHub, by its path from the root of the repository. */
export const sourceUrl = (path: string) => `${GITHUB_URL}/blob/main/${path}`;
/**
 * Proves to search engines that a list of new pages comes from this site (IndexNow). It is no secret: the
 * file with its name lies at the root of the site for all to read.
 */
export const INDEX_NOW_KEY = "b2e9b292aac7393ada629b745b93eb30";
/** What search engines ask an owner to print on the front page. */
export const verification: { google?: string; bing?: string } = {};
