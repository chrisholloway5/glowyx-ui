/** Set when the site stands below a path, such as "/shop". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const site = {
  // TODO: a name that belongs to nobody. Look it up first.
  name: "Magazine",
  /** Where it stands on the web: for the sitemap, and for links that people share. */
  url: "https://magazine.example",
  /** Of the pictures beside a shared link, and of the bar around the page on a phone. White words stand on it. */
  colour: "#1f2937",
};

export interface Page {
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

const page = (path: `/${string}`, title: string, description: string): Page => ({
  title,
  description,
  href: `${base}${path}`,
});

/** Every page, once. The menus, the sitemap and all links take the address from here. */
export const pages = {
  home: page("/", "Magazine", "TODO: say in one sentence what the site is for."),
};

/** For the sitemap and the pictures of shared links: with the pages that are made from a list. */
export const allPages = (): Page[] => Object.values(pages);
