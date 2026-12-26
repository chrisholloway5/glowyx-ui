import { CHANGELOG, changesIn, inWords, type Part, releases } from "../../content/changelog.ts";
import { GITHUB_URL } from "../../content/site.ts";
import { withBasePath } from "../base-path";
import { Changes } from "../changes";
import { DocsPage } from "../docs-page";
import type { NavPage } from "../nav";
import { PageNavLinks } from "../page-nav";
import { SubHeading, TextLink } from "../prose";
import { Trail } from "../trail";

/** From this many groups on, somebody looks for one of them and doesn't read them all. */
const FOLD_FROM = 6;

/** A part of a version. A long list of groups is folded, each with how much is in it. */
function PartOf({ part }: { part: Part }) {
  const { blocks, groups } = part;
  const folds = groups.length >= FOLD_FROM;
  return (
    <>
      {blocks.length > 0 ? <Changes blocks={blocks} /> : null}
      {groups.map((group) =>
        folds ? (
          <details key={group.id} className="changes-group">
            <summary>
              <h3 id={group.id}>{group.title}</h3>
              <span>{changesIn({ ...group, groups: [] })}</span>
            </summary>
            <Changes blocks={group.blocks} />
          </details>
        ) : (
          <div key={group.id} className="flex flex-col gap-3">
            <SubHeading id={group.id}>{group.title}</SubHeading>
            <Changes blocks={group.blocks} />
          </div>
        ),
      )}
    </>
  );
}

/** One version, with all that changed in it. */
export function ReleasePage({ version }: { version: string }) {
  const all = releases();
  const release = all.find((each) => each.version === version);
  if (!release) throw new Error(`The changelog has no version ${version}`);
  const { day, path, opening, parts } = release;
  // From the oldest to the newest, so that Next is the version after this one.
  const inOrder = all.map((each): NavPage => [each.path, `Version ${each.version}`]).reverse();
  return (
    <DocsPage
      path={<Trail steps={[["Changelog", CHANGELOG]]} />}
      title={`Version ${version}`}
      lead={
        <>
          What changed in Glowyx UI {version}, which came out on{" "}
          <time dateTime={day}>{inWords(day)}</time>.
        </>
      }
      facts={
        <>
          The code and the docs as they were then:{" "}
          <TextLink href={`${GITHUB_URL}/tree/v${version}`}>v{version} on GitHub</TextLink>. This
          page{" "}
          <a href={withBasePath(`${path}index.md`)} className="prose-link">
            as Markdown
          </a>
          .
        </>
      }
      sections={[
        ...(opening.length > 0
          ? [
              {
                id: "in-short",
                title: parts.length > 0 ? "In short" : "What changed",
                content: <Changes blocks={opening} />,
              },
            ]
          : []),
        ...parts.map((part) => ({
          id: part.id,
          title: part.title,
          content: <PartOf part={part} />,
        })),
      ]}
      foot={<PageNavLinks guides={inOrder} categories={[]} pathname={path} />}
    />
  );
}
