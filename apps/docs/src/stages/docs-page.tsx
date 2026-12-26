"use client";

import { DocsPage, type DocsPageProps } from "../blocks/docs-page/docs-page";
import { path as ourPath, tree as ourTree } from "../blocks/docs-page/docs-page-data";
import { placeInTree } from "../blocks/docs-page/docs-page-places";
import { SiteFooterDocs } from "../blocks/site-footer-docs/site-footer-docs";
import { SiteHeaderDocs } from "../blocks/site-header-docs/site-header-docs";

/** The page as a site has it: between the header and the footer of the documentation. */
export default function Page({ tree = ourTree, path = ourPath, ...props }: DocsPageProps) {
  const { previous, next } = placeInTree(tree, path);
  return (
    <>
      <SiteHeaderDocs path={path} results="/search" />
      <DocsPage
        // The docs have a `main` round it already.
        inMain
        tree={tree}
        path={path}
        foot={<SiteFooterDocs path={path} previous={previous} next={next} />}
        {...props}
      />
    </>
  );
}
