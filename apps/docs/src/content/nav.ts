export interface NavGroup {
  title: string;
  items: { title: string; href: string }[];
}

/** The docs sidebar: "Getting started", then the component categories from the spec. */
export const nav: NavGroup[] = [
  {
    title: "Getting started",
    items: [{ title: "Installation", href: "/docs/getting-started/" }],
  },
];
