import { type BreadcrumbsEntry, SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";
import { site } from "@/content/site";

export const text = {
  title: `${site.name} for museums`,
  description:
    "Forty rooms, one long night, and every guide in the right place. This is how houses with a collection plan theirs.",
  action: { label: "See a finished plan", href: "#example" },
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
  { label: "Home", href: "#home" },
  { label: "Who it's for", href: "#who" },
  { label: "Museums" },
];

/** For `look="picture"`: an `img` with an empty `alt`, or any element that fills its box. */
export const picture: ReactNode = <SamplePicture scene="street" label="" className="size-full" />;
