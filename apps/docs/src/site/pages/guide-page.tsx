import { type GuideSlug, guideList } from "../../content/guides.ts";
import type { Guide } from "../../guides/types";
import { DocsPage } from "../docs-page";

/** A guide in the frame of the docs' pages. */
export function GuidePage({ slug, guide }: { slug: GuideSlug; guide: Guide }) {
  const title = guideList.find((each) => each.slug === slug)?.title ?? slug;
  return <DocsPage title={title} {...guide} />;
}
