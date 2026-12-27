import type { ReactNode } from "react";
import { CHANGELOG } from "../content/changelog.ts";
import type { PageItem } from "../content/item.ts";
import { isDrawn, itemHref } from "../content/kinds.ts";
import { isReleased, npmVersion, onNpm } from "../content/on-npm.ts";
import { GITHUB_URL, sourceUrl } from "../content/site.ts";
import { sourceOf } from "../content/source-file.ts";
import { withBasePath } from "./base-path";
import { SiteLink } from "./site-link";

/**
 * A plain link, to what is no page of the site. The rest of its look is in app/styles/page.css;
 * the mode with more contrast underlines what has this class.
 */
function FootLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="hover:underline">
      {children}
    </a>
  );
}

/** The form for bugs, with the piece's name in the title already. */
const reportUrl = (title: string) =>
  `${GITHUB_URL}/issues/new?template=bug_report.yml&title=${encodeURIComponent(`${title}: `)}`;

/**
 * What stands last on a piece's page: the page as plain text, its source, and whether npm has it yet. The
 * version that all pages are about stands under it (docs-version.tsx).
 */
export function PageFoot({ item }: { item: PageItem }) {
  // A font has no source of ours, only the lines that load it.
  const source = sourceOf(item) ?? `apps/docs/src/content/items/${item.id}.ts`;
  const inPackage = isDrawn(item) || item.kind === "hook";
  const newer = isReleased() ? `Not on npm yet: newer than ${npmVersion()}` : "Not on npm yet";
  return (
    <ul
      aria-label="About this page"
      className="page-foot flex flex-wrap gap-x-6 gap-y-2 border-border border-t pt-5 text-muted-foreground text-sm print:hidden"
    >
      <li>
        <FootLink href={withBasePath(`${itemHref(item)}index.md`)}>This page as Markdown</FootLink>
      </li>
      <li>
        <FootLink href={sourceUrl(source)}>Source on GitHub</FootLink>
      </li>
      <li>
        <FootLink href={reportUrl(item.title)}>Report a problem</FootLink>
      </li>
      {inPackage && !onNpm(item.id) ? (
        <li className="sm:ms-auto">
          <SiteLink href={CHANGELOG} className="hover:underline">
            {newer}
          </SiteLink>
        </li>
      ) : null}
    </ul>
  );
}
