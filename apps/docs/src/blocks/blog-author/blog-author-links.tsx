"use client";

import { PersonLinks, type PersonLinksProps } from "glowyx-ui";
import { labels as ourLabels } from "./blog-author-data";

/** The ways to reach somebody. Their names are functions, which no server can send along. */
export function BlogAuthorLinks({ labels, ...props }: Omit<PersonLinksProps, "ref">) {
  return <PersonLinks labels={{ ...ourLabels, ...labels }} {...props} />;
}
