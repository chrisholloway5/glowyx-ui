import { type Block, changesIn, FEED, inWords, releases } from "../../content/changelog.ts";
import { npmVersion } from "../../content/on-npm.ts";
import { GITHUB_URL } from "../../content/site.ts";
import { withBasePath } from "../base-path";
import { Changes } from "../changes";
import { DocsPage } from "../docs-page";
import { TextLink } from "../prose";

/** What a version says of itself first, up to the command that installs it. */
function firstOf(opening: readonly Block[]): readonly Block[] {
  const command = opening.findIndex(({ kind }) => kind === "code");
  return command > 0 ? opening.slice(0, command) : opening;
}

/** Every version with its first words and the way to its page, the newest first. */
export function ChangelogPage() {
  return (
    <DocsPage
      title="Changelog"
      lead="What each version of Glowyx UI brought, what it mended, and what to know before you update."
      facts={
        <>
          On npm today: {npmVersion()}. To hear of the next one, follow{" "}
          <a href={withBasePath(FEED)} className="prose-link">
            the feed
          </a>{" "}
          or <TextLink href={`${GITHUB_URL}/releases`}>the releases on GitHub</TextLink>. The page
          of a version leads to its code and its docs as they were then.
        </>
      }
      sections={releases().map(({ version, day, path, opening, parts }) => ({
        id: `v${version.replaceAll(".", "-")}`,
        title: version,
        content: (
          <>
            <p className="-mt-3 text-muted-foreground text-sm">
              <time dateTime={day}>{inWords(day)}</time>
            </p>
            <Changes blocks={firstOf(opening)} />
            <ul className="link-list flex flex-wrap gap-x-5 text-sm">
              {parts.map((part) => {
                const count = changesIn(part);
                return (
                  <li key={part.id}>
                    <TextLink href={`${path}#${part.id}`}>
                      {part.title}
                      {count > 0 ? ` (${count})` : ""}
                    </TextLink>
                  </li>
                );
              })}
            </ul>
            <p>
              <TextLink href={path} className="font-medium">
                All of {version}
              </TextLink>
            </p>
          </>
        ),
      }))}
    />
  );
}
