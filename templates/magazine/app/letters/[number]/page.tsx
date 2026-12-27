import {
  Container,
  formatDate,
  Link,
  NextLink,
  PreviousLink,
  PreviousNext,
  Prose,
} from "glowyx-ui";
import { Blocks } from "@/components/article-text";
import { Frame } from "@/components/frame";
import { NewsletterInline } from "@/components/newsletter-inline/newsletter-inline";
import { PageHead } from "@/components/page-head";
import { WithoutScripts } from "@/components/without-scripts";
import { nextLetter } from "@/content/newsletters";
import { addressOf, paper } from "@/content/paper";
import { pageAt, pages } from "@/content/site";
import { letters as words } from "@/content/words";
import { letters } from "@/lib/letters";
import { metadataOf } from "@/lib/metadata";

export const dynamicParams = false;
export const generateStaticParams = () =>
  letters().map(({ number }) => ({ number: String(number) }));

interface Props {
  params: Promise<{ number: string }>;
}

async function find({ params }: Props) {
  const { number } = await params;
  const all = letters();
  const at = all.findIndex((letter) => letter.number === Number(number));
  const letter = all[at];
  if (!letter) throw new Error(`content/letters/ has no ${number}.md that has gone out`);
  // The newest is the first.
  return { letter, before: all[at + 1], after: all[at - 1] };
}

export async function generateMetadata(props: Props) {
  return metadataOf(pageAt((await find(props)).letter.href));
}

export default async function LetterRoute(props: Props) {
  const { letter, before, after } = await find(props);
  const { number, subject, sent, from, href, blocks } = letter;
  return (
    <Frame path={href} hasLetter={false}>
      <article>
        <PageHead title={subject}>
          <p className="text-base/6">
            {words.number(number)},{" "}
            <time dateTime={sent}>
              {formatDate(sent, { locale: paper.locale, dateStyle: "long" })}
            </time>
            . {words.from(from.name)}.{" "}
            <Link href={addressOf(`/mails/letter-${number}.html`)}>{words.mail}</Link>
          </p>
        </PageHead>
        <Container className="pt-8 pb-12">
          <Prose size="lg">
            <Blocks blocks={blocks} />
          </Prose>
          <PreviousNext className="mt-12 max-w-prose print:hidden">
            {before && (
              <PreviousLink href={before.href} label={words.before} title={before.subject} />
            )}
            {after && <NextLink href={after.href} label={words.after} title={after.subject} />}
          </PreviousNext>
        </Container>
      </article>
      <NewsletterInline
        look="panel"
        rhythm={{
          often: words.often,
          length: words.length,
          ...(nextLetter && { next: nextLetter.day }),
        }}
        last={null}
        privacyHref={pages.privacy.href}
        locale={paper.locale}
        className="print:hidden noscript:hidden"
      />
      <WithoutScripts />
    </Frame>
  );
}
