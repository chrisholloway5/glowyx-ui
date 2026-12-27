import { Callout, NextLink, PreviousLink, PreviousNext, Section } from "glowyx-ui";
import { Fragment } from "react";
import { labels, releases } from "@/components/changelog-page/changelog-page-data";
import { CtaBar } from "@/components/cta-bar/cta-bar";
import { PageIntroPlain } from "@/components/page-intro-plain/page-intro-plain";
import { StoryText } from "@/components/story-text";
import { pages, storyPages } from "@/content/site";
import { type Story, stories } from "@/content/stories";
import { storyContent, storyLabels } from "@/content/story-pages";
import { kindsOf, newsHead } from "@/lib/news";

type Params = { params: Promise<{ story: Story["id"] }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(stories).map((story) => ({ story }));

/** The releases that have a page, the newest first as in the list. */
const told = releases.filter(({ id }) => id in stories);
const pageOf = (release: (typeof told)[number] | undefined) =>
  release && storyPages[release.id as Story["id"]];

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
  const older = pageOf(told[at + 1]);
  const newer = pageOf(told[at - 1]);
  const kinds = kindsOf(release);
  return (
    <>
      <PageIntroPlain
        trail={[
          { label: "Home", href: pages.home.href },
          { label: pages.news.title, href: pages.news.href },
          { label: title },
        ]}
        title={title}
        description={description}
        date={date}
        labels={{ changed: version ? `${labels.version} ${version},` : "" }}
        action={null}
      />
      <Section width="sm" spacing="sm">
        {notice && (
          <Callout tone="warning" toneLabel={null} className="mb-8">
            <strong>{labels.notice}</strong> {notice}
          </Callout>
        )}
        <StoryText>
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
        </StoryText>
        <PreviousNext label={storyLabels.more} variant="plain" className="mt-14">
          {newer && (
            <PreviousLink label={storyLabels.newer} title={newer.title} href={newer.href} />
          )}
          {older && <NextLink label={storyLabels.older} title={older.title} href={older.href} />}
        </PreviousNext>
      </Section>
      <CtaBar />
    </>
  );
}
