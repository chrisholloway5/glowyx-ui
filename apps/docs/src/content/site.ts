/** Where the site and the repository are. Nothing else, so that client files and plain Node read it alike. */
export const SITE_URL = "https://chrisholloway5.github.io/glowyx-ui";
/** The copy registry: `${REGISTRY_URL}/button.json`. */
export const REGISTRY_URL = `${SITE_URL}/r`;
export const GITHUB_URL = "https://github.com/chrisholloway5/glowyx-ui";
/** A file on GitHub, by its path from the root of the repository. */
export const sourceUrl = (path: string) => `${GITHUB_URL}/blob/main/${path}`;
/** What search engines ask an owner to print on the front page. */
export const verification: { google?: string; bing?: string } = {};
