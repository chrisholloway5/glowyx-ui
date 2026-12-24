import type { ReactNode } from "react";
import type { PageItem } from "../content/item.ts";
import { isDrawn, itemHref } from "../content/kinds.ts";
import { isReleased, npmVersion, onNpm } from "../content/on-npm.ts";
import { GITHUB_URL, sourceUrl } from "../content/site.ts";
import { sourceOf } from "../content/source-file.ts";
import { withBasePath } from "./base-path";

/** A plain link: none of these leads to a page of the site. */
function FootLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex min-h-6 items-center rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {children}
    </a>
  );
}

/** The form for bugs, with the piece's name in the title already. */
const reportUrl = (title: string) =>
  `${GITHUB_URL}/issues/new?template=bug_report.yml&title=${encodeURIComponent(`${title}: `)}`;

/** What stands last on a piece's page: the page as plain text, its source, and the version it describes. */
export function PageFoot({ item }: { item: PageItem }) {
  // A font has no source of ours, only the lines that load it.
  const source = sourceOf(item) ?? `apps/docs/src/content/items/${item.id}.ts`;
  const inPackage = isDrawn(item) || item.kind === "hook";
  const version = npmVersion();
  const newer = isReleased() ? `Not on npm yet: newer than ${version}` : "Not on npm yet";
  return (
    <ul
      aria-label="About this page"
      className="flex flex-wrap gap-x-6 gap-y-2 border-border border-t pt-5 text-muted-foreground text-sm print:hidden"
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
      {inPackage ? (
        <li className="sm:ms-auto">
          <FootLink href={sourceUrl("packages/ui/CHANGELOG.md")}>
            {onNpm(item.id) ? `On npm: ${version}` : newer}
          </FootLink>
        </li>
      ) : null}
    </ul>
  );
}
