import { type BreadcrumbsEntry, SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";
import { pages, places, site } from "@/content/site";

/** The page of a feature has a title and a sentence of its own, in content/features.ts. */
export const text = {
  title: site.name,
  description: site.description,
  action: { label: "Start a plan", href: places.start },
};

export const labels = {
  /** The name of the path, for a screen reader. */
  trail: "Breadcrumbs",
  /** On the button that opens what a long path leaves out. */
  more: "More pages",
  /** On a phone, in place of the path. */
  back: (page: string) => `Back to ${page}`,
  /** Before the `date`. */
  changed: "Last changed",
};

/** The language of the date. */
export const locale = "en-US";

/** From the first page to this one. The last entry is the page itself and needs no address. */
export const trail: readonly BreadcrumbsEntry[] = [
  { label: "Home", href: pages.home.href },
  { label: site.name },
];

/** For `look="picture"`: an `img` with an empty `alt`, or any element that fills its box. */
export const picture: ReactNode = <SamplePicture scene="street" label="" className="size-full" />;
