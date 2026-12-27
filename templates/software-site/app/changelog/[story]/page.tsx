import { Callout, Prose, Section } from "glowyx-ui";
import { Fragment } from "react";
import { ArticleEnd } from "@/components/article-end/article-end";
import { ArticleHeader } from "@/components/article-header/article-header";
import { labels, releases } from "@/components/changelog-page/changelog-page-data";
import { CtaBar } from "@/components/cta-bar/cta-bar";
import { pages, storyPages } from "@/content/site";
import { type Story, stories } from "@/content/stories";
import { storyContent, storyLabels } from "@/content/story-pages";
import { kindsOf, newsHead } from "@/lib/news";

type Params = { params: Promise<{ story: Story["id"] }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(stories).map((story) => ({ story }));

/** The releases that have a page, the newest first as in the list. */
const told = releases.filter(({ id }) => id in stories);

export async function generateMetadata({ params }: Params) {
  return newsHead(storyPages[(await params).story]);
}

export default async function StoryPage({ params }: Params) {
  const { story: id } = await params;
  const { title, description } = stories[id];
  const at = told.findIndex((release) => release.id === id);
  const release = told[at];
  if (!release) {
    throw new Error(
      `content/stories.ts tells of "${id}", and no release in changelog-page-data.tsx has this id.`,
    );
  }
  const { date, version, notice, changes = {} } = release;
  const { href } = storyPages[id];
  const beside = (step: 1 | -1) => {
    const next = told[at + step];
    return next ? { title: next.title, href: storyPages[next.id as Story["id"]].href } : null;
  };
  const kinds = kindsOf(release);
  return (
    <>
      <ArticleHeader
        article={{
          id,
          href,
          title,
          summary: description,
          // Leads to its place among all releases.
          topics: version
            ? [
                {
                  id: "version",
                  name: `${labels.version} ${version}`,
                  href: `${pages.news.href}#${id}`,
                },
              ]
            : [],
          authors: [],
          published: date,
        }}
        back={{ label: pages.news.title, href: pages.news.href }}
        picture={null}
        portraits={null}
      />
      <Section width="sm" spacing="sm">
        {notice && (
          <Callout tone="warning" toneLabel={null} className="mb-8">
            <strong>{labels.notice}</strong> {notice}
          </Callout>
        )}
        <Prose size="lg" measure="none">
          {storyContent[id]}
          {kinds.length > 0 && <h2>{storyLabels.changes}</h2>}
          {kinds.map((kind) => (
            <Fragment key={kind}>
              <h3>{labels.kinds[kind]}</h3>
              <ul>
                {changes[kind]?.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </Fragment>
          ))}
        </Prose>
      </Section>
      <ArticleEnd article={id} topics={[]} question={false} older={beside(1)} newer={beside(-1)} />
      <CtaBar />
    </>
  );
}
