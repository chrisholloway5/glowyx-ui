import { ownPages } from "../content/pages.ts";
import type { MainLink } from "./nav";

/** The links of the header, each with the part of the site it stands for. For server files alone. */
const all: readonly MainLink[] = [
  {
    href: "/docs/components/",
    title: "Components",
    under: ["/docs/components/", "/docs/categories/", "/docs/hooks/", "/docs/helpers/"],
  },
  // The sections too: at 1024 px the header has no room for a sixth link.
  {
    href: "/docs/templates/",
    title: "Templates",
    under: ["/docs/templates/", "/templates/", "/docs/blocks/", "/blocks/"],
  },
  { href: "/docs/icons/", title: "Icons", under: ["/docs/icons/"] },
  {
    href: "/docs/themes/",
    title: "Themes",
    under: ["/docs/themes/", "/docs/fonts/", "/docs/variables/", "/theme/"],
  },
  // Every other page of the docs is a guide. The link leads to the first.
  { href: "/docs/getting-started/", title: "Guides", under: ["/docs/", "/changelog/"] },
];

/** Without those whose page is still to come. */
export const mainLinks = all.filter(({ href }) =>
  ownPages.some(({ path, soon }) => path === href && !soon),
);
