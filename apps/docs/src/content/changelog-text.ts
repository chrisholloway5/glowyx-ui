/** The changelog for readers that aren't browsers: its Markdown for assistants, and its feed. For scripts. */
import {
  type Block,
  CHANGELOG,
  changesIn,
  FEED,
  type Inline,
  inWords,
  type Release,
  releases,
} from "./changelog.ts";
import type { SitePage } from "./pages.ts";
import { GITHUB_URL, SITE_URL } from "./site.ts";
import { twinUrl } from "./twins.ts";

const lines = (all: readonly string[]) => all.map((line) => `- ${line}`).join("\n");

/** A page of the changelog as Markdown: all versions with the way to each, or one with all that changed. */
export function changelogMarkdown({ path, title, description }: SitePage): string {
  const all = releases();
  const release = all.find((each) => each.path === path);
  const parts = release
    ? [
        `# ${title}`,
        `What changed in Glowyx UI ${release.version}, which came out on ${inWords(release.day)}.`,
        lines([
          `Page: ${SITE_URL}${path}`,
          `The code and the docs as they were then: ${GITHUB_URL}/tree/v${release.version}`,
          `All versions: ${twinUrl(CHANGELOG)}`,
        ]),
        // The version's own heading is the page's now, so the smaller ones move up.
        release.text.replace(/^#(#{2,3} )/gm, "$1"),
      ]
    : [
        `# ${title}`,
        description,
        lines([`Page: ${SITE_URL}${path}`, `Feed: ${SITE_URL}${FEED}`]),
        lines(
          all.map(
            ({ version, day, path, parts }) =>
              `[${version}](${twinUrl(path)}), ${inWords(day)}${parts.length > 0 ? `: ${parts.map((part) => part.title).join(", ")}` : ""}`,
          ),
        ),
      ];
  return `${parts.join("\n\n")}\n`;
}

const escaped = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const inlineHtml = (words: readonly Inline[]): string =>
  words
    .map((word) => {
      if (typeof word === "string") return escaped(word);
      if ("code" in word) return `<code>${escaped(word.code)}</code>`;
      if ("strong" in word) return `<strong>${inlineHtml(word.strong)}</strong>`;
      return `<a href="${escaped(word.href)}">${inlineHtml(word.words)}</a>`;
    })
    .join("");

const html = (blocks: readonly Block[]): string =>
  blocks
    .map((block) => {
      if (block.kind === "code") return `<pre><code>${escaped(block.code)}</code></pre>`;
      if (block.kind === "text") return `<p>${inlineHtml(block.words)}</p>`;
      return `<ul>${block.items.map((item) => `<li>${html(item)}</li>`).join("")}</ul>`;
    })
    .join("");

/** What a feed reader shows of a version: its first words, and its parts, each with the way to it. */
function entryHtml({ opening, parts, path }: Release): string {
  const links = parts.map((part) => {
    const count = changesIn(part);
    const link = `<a href="${SITE_URL}${path}#${part.id}">${escaped(part.title)}</a>`;
    return `<li>${link}${count > 0 ? ` (${count})` : ""}</li>`;
  });
  return `${html(opening)}${links.length > 0 ? `<ul>${links.join("")}</ul>` : ""}`;
}

/** The feed, in Atom. A version keeps its address for good, and that is what a reader knows it by. */
export function atomFeed(all: readonly Release[] = releases()): string {
  const entries = all.map((release) => {
    const { version, day, path } = release;
    const url = `${SITE_URL}${path}`;
    return `<entry>
<title>Glowyx UI ${version}</title>
<id>${url}</id>
<link href="${url}"/>
<updated>${day}T00:00:00Z</updated>
<content type="html">${escaped(entryHtml(release))}</content>
</entry>`;
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">
<title>Glowyx UI: new versions</title>
<subtitle>What each version brought, and what to know before you update.</subtitle>
<id>${SITE_URL}${CHANGELOG}</id>
<link href="${SITE_URL}${CHANGELOG}"/>
<link rel="self" type="application/atom+xml" href="${SITE_URL}${FEED}"/>
<updated>${all[0]?.day ?? "2026-12-24"}T00:00:00Z</updated>
<author><name>Glowyx UI</name></author>
${entries.join("\n")}
</feed>
`;
}
