import { Container, formatArticleDate, formatDate, Link, Prose } from "glowyx-ui";
import { Blocks } from "@/components/article-text";
import { Frame } from "@/components/frame";
import { PageHead } from "@/components/page-head";
import { Picture } from "@/components/picture";
import { paper } from "@/content/paper";
import { pages } from "@/content/site";
import { about as words } from "@/content/words";
import { type Writer, writers } from "@/content/writers";
import { aboutText } from "@/lib/about";
import { articles } from "@/lib/articles";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.about);

const heading = "text-2xl/8 tracking-tight";

function OneOfUs({ writer: { name, role, tool, until, href } }: { writer: Writer }) {
  return (
    <li className="group relative min-w-0">
      <div className="aspect-square overflow-clip bg-muted">
        <Picture name={tool} className="size-full object-cover" />
      </div>
      <h3 className="mt-3 text-xl/6">
        <a
          href={href}
          className="underline-offset-4 after:absolute after:inset-0 group-hover:underline"
        >
          {name}
        </a>
      </h3>
      <p className="mt-1 text-muted-foreground">
        {until
          ? `${words.left} ${formatArticleDate(until, { locale: paper.locale, parts: { month: "long", year: "numeric" } })}`
          : role}
      </p>
    </li>
  );
}

export default function About() {
  const corrections = articles()
    .flatMap((piece) => piece.corrections.map((correction) => ({ piece, ...correction })))
    .sort((a, b) => b.date.localeCompare(a.date, "en"));
  return (
    <Frame path={pages.about.href}>
      <PageHead title={words.title}>{words.text}</PageHead>
      <Container className="grid gap-16 pt-12 pb-20">
        <section aria-labelledby="people">
          <h2 id="people" className={heading}>
            {words.people}
          </h2>
          <ul className="m-0 mt-6 grid list-none grid-cols-2 gap-x-6 gap-y-10 p-0 md:grid-cols-4 md:gap-x-8">
            {writers.map((writer) => (
              <OneOfUs key={writer.id} writer={writer} />
            ))}
          </ul>
        </section>
        <Prose size="lg">
          <Blocks blocks={aboutText()} />
        </Prose>
        <section
          id="corrections"
          aria-labelledby="corrections-title"
          className="border-foreground border-t-2 pt-4 md:grid md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-x-12"
        >
          <div>
            <h2 id="corrections-title" className={heading}>
              {words.corrections}
            </h2>
            <p className="mt-2 max-w-sm text-pretty text-muted-foreground">
              {corrections.length > 0 ? words.correctionsText : words.noCorrections}
            </p>
          </div>
          <ol className="m-0 max-w-prose list-none p-0 max-md:mt-4">
            {corrections.map(({ piece, date, inside }) => (
              <li
                key={`${piece.id} ${date}`}
                className="border-border border-b py-5 first:pt-0 last:border-0"
              >
                <p className="text-muted-foreground text-sm">
                  <time dateTime={date}>
                    {formatDate(date, { locale: paper.locale, dateStyle: "long" })}
                  </time>
                </p>
                <p className="mt-1 font-medium">
                  <Link href={piece.href} tone="default">
                    {piece.title}
                  </Link>
                </p>
                <Prose measure="none" className="mt-1">
                  <Blocks blocks={inside} />
                </Prose>
              </li>
            ))}
          </ol>
        </section>
        <section
          id="imprint"
          aria-labelledby="imprint-title"
          className="border-foreground border-t-2 pt-4 md:grid md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-x-12"
        >
          <h2 id="imprint-title" className={heading}>
            {words.imprint}
          </h2>
          <address className="not-italic text-lg/7 max-md:mt-3">
            {paper.publisher.name}
            {paper.publisher.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
            <span className="block">
              {words.editor}: {paper.publisher.editor}
            </span>
            <Link href={`mailto:${paper.email}`} className="wrap-anywhere">
              {paper.email}
            </Link>
          </address>
        </section>
      </Container>
    </Frame>
  );
}
