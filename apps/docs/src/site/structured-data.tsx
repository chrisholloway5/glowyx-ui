import type { PageItem } from "../content/item.ts";
import { isDrawn } from "../content/kinds.ts";
import { npmVersion, onNpm } from "../content/on-npm.ts";
import { GITHUB_URL, SITE_URL, sourceUrl } from "../content/site.ts";
import { sourceOf } from "../content/source-file.ts";
import { trailOf } from "../content/trail.ts";
import { pageAt, pagesByPath, pieceAt, shareImage } from "./page-metadata";

/** The package's page on npm. */
const NPM_URL = "https://www.npmjs.com/package/glowyx-ui";

/** Whether people can import a piece from the version on npm. */
const inPackage = (item: PageItem) => (isDrawn(item) || item.kind === "hook") && onNpm(item.id);

/** The front page is the site and the library itself. Google takes the site's name from it. */
const frontPage = (): object[] => {
  const url = `${SITE_URL}/`;
  return [
    { "@type": "WebSite", name: "Glowyx UI", alternateName: ["Glowyx", "glowyx-ui.com"], url },
    {
      "@type": "SoftwareSourceCode",
      name: "Glowyx UI",
      description: pageAt("/").description,
      url,
      image: shareImage("/"),
      codeRepository: GITHUB_URL,
      // The same library on GitHub and npm, so that a search engine takes the three for one thing.
      sameAs: [GITHUB_URL, NPM_URL],
      author: {
        "@type": "Person",
        name: "chrisholloway5",
        url: "https://github.com/chrisholloway5",
      },
      programmingLanguage: "TypeScript",
      runtimePlatform: "React",
      license: sourceUrl("LICENSE"),
      usageInfo: `${SITE_URL}/docs/pricing/`,
      version: npmVersion(),
    },
  ];
};

/** What a page is, in the words of schema.org: its place on the site, and for a piece its source. */
export function structuredData(path: string): object[] {
  if (path === "/") return frontPage();
  const page = pageAt(path);
  const item = pieceAt(path);
  const url = `${SITE_URL}${path}`;
  const trail = {
    "@type": "BreadcrumbList",
    itemListElement: trailOf(page, pagesByPath(), item).map((step, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: step.title,
      item: `${SITE_URL}${step.path}`,
    })),
  };
  // A font isn't our code: its page only says how to load it.
  if (!item || item.kind === "font") return [trail];
  return [
    trail,
    {
      "@type": "SoftwareSourceCode",
      name: item.title,
      description: item.description,
      url,
      image: shareImage(path),
      codeRepository: sourceUrl(sourceOf(item) ?? ""),
      programmingLanguage: item.kind === "theme" ? "CSS" : "TypeScript",
      ...(item.kind !== "theme" && { runtimePlatform: "React" }),
      license: sourceUrl("LICENSE"),
      usageInfo: `${SITE_URL}/docs/pricing/`,
      ...(inPackage(item) && { version: npmVersion() }),
    },
  ];
}

/** For search engines, which show a page's place on the site under its title. Every route of the docs has it. */
export function StructuredData({ path }: { path: string }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": structuredData(path) });
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: our own data, and nothing in it can end the script
      dangerouslySetInnerHTML={{ __html: json.replaceAll("<", "\\u003c") }}
    />
  );
}
