import { type GuideSlug, guideList } from "../../content/guides.ts";
import type { Guide } from "../../guides/types";
import { AheadOfNpm } from "../ahead-of-npm";
import { DocsPage } from "../docs-page";

/** A guide in the frame of the docs' pages. */
export function GuidePage({ slug, guide }: { slug: GuideSlug; guide: Guide }) {
  const title = guideList.find((each) => each.slug === slug)?.title ?? slug;
  const sections = guide.sections.map((section) => ({
    ...section,
    content: <AheadOfNpm>{section.content}</AheadOfNpm>,
  }));
  return <DocsPage title={title} {...guide} sections={sections} />;
}
