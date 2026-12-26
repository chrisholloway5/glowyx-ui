import { cn } from "cn";
import {
  Badge,
  buttonVariants,
  CodeBlock,
  formatDate,
  Link,
  LinkArea,
  LinkOverlay,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { Metadata } from "next";
import { releases } from "@/components/changelog-page/changelog-page-data";
import { CodeTabs } from "@/components/code-tabs";
import { PlottedSheet } from "@/components/plotted-sheet";
import { code, line, paper, speed } from "@/content/figure";
import { home } from "@/content/home";
import { newest, versions } from "@/content/product";
import { pages, site, startOf } from "@/content/site";
import { locale, words } from "@/content/words";
import { lengthOf } from "@/lib/geometry";
import { handbookOf } from "@/lib/handbook";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = {
  ...metadataOf(pages.home),
  title: { absolute: `${site.name} ${words.handbook}` },
};

const length = lengthOf(line);
const languages = { JavaScript: "js", Python: "python" } as const;

export default function Home() {
  const [release] = releases;
  return (
    <main id="main" className="flex-1">
      <div className="mx-auto max-w-[84rem] px-4 pt-10 pb-20 sm:px-6 lg:px-8 lg:pt-14">
        <div className="grid grid-cols-1 gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="lg:pt-5">
            <p className="text-muted-foreground">
              {words.handbook} <span className="font-mono">{newest.name}</span>
            </p>
            <h1 className="lettering mt-2 wrap-break-word text-balance text-[clamp(3.25rem,13vw,5.75rem)]/[0.86]">
              {pages.home.title}
            </h1>
            <p className="mt-6 max-w-md text-pretty text-lg/7 text-muted-foreground">{home.lead}</p>
            <a
              href={startOf().href}
              className={cn(
                buttonVariants({ size: "lg" }),
                "mt-8 h-auto min-h-10 max-w-full whitespace-normal py-2",
              )}
            >
              {home.begin}
              <ArrowRightIcon aria-hidden="true" />
            </a>
          </div>
          <figure>
            <PlottedSheet label={home.picture} />
            <figcaption className="flex flex-wrap justify-between gap-x-6 pt-3 pl-5 text-muted-foreground text-sm">
              <span>{home.length(length / 1000)}</span>
              <span>{home.time(length / speed, speed)}</span>
              <span>
                {paper.name}, {paper.width} × {paper.height} mm
              </span>
            </figcaption>
          </figure>
        </div>

        <section className="mt-20 grid grid-cols-1 gap-x-16 gap-y-6 lg:mt-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 className="lettering text-[2.75rem]/[0.95]">{home.code.title}</h2>
            <p className="mt-3 max-w-md text-pretty text-muted-foreground">{home.code.text}</p>
          </div>
          <div className="lg:ps-5">
            <CodeTabs
              label={words.languages}
              tabs={Object.entries(code).map(([name, text]) => ({
                name,
                code: <CodeBlock code={text} language={languages[name as keyof typeof code]} />,
              }))}
            />
          </div>
        </section>

        <section className="mt-20 lg:mt-28" id="contents">
          <h2 className="lettering text-[2.75rem]/[0.95]">{home.contents}</h2>
          <div className="mt-6 border-foreground border-t-2">
            {handbookOf(newest.id).map(({ number, title, sheets }) => (
              <section
                key={number}
                className="grid border-b lg:grid-cols-[minmax(0,5fr)_minmax(0,16fr)]"
              >
                <h3 className="lettering flex gap-3 py-3 text-3xl/none">
                  <span className="text-primary">{number}</span>
                  {title}
                </h3>
                <ul className="lg:border-s">
                  {sheets.map((sheet) => (
                    <LinkArea
                      key={sheet.href}
                      render={<li />}
                      className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-y-0.5 border-t py-3 hover:bg-muted md:grid-cols-[2.5rem_14rem_minmax(0,1fr)] lg:ps-4 lg:first:border-t-0"
                    >
                      <span className="font-mono text-muted-foreground text-sm/6">
                        {sheet.number}
                      </span>
                      <LinkOverlay href={sheet.href} tone="default" className="font-semibold">
                        {sheet.title}
                      </LinkOverlay>
                      <p className="text-pretty text-muted-foreground max-md:col-start-2 md:pe-4">
                        {sheet.description}
                      </p>
                    </LinkArea>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {versions.slice(1).map(({ id, name }) => (
            <p key={id} className="mt-4">
              <Link href={startOf(id).href}>{home.older(name)}</Link>
            </p>
          ))}
        </section>

        {release && (
          <section className="mt-20 grid gap-y-4 lg:mt-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,16fr)]">
            <h2 className="lettering text-[2.75rem]/[0.95]">{home.news}</h2>
            <div className="lg:ps-4">
              <p className="flex items-center gap-3 text-muted-foreground">
                <Badge variant="outline">{release.version}</Badge>
                <time dateTime={release.date}>
                  {formatDate(release.date, { locale, dateStyle: "long" })}
                </time>
              </p>
              <h3 className="lettering mt-2 text-3xl/none">{release.title}</h3>
              <p className="mt-1 max-w-prose text-pretty text-muted-foreground">
                {release.description}
              </p>
              <Link href={pages.news.href} className="mt-3 inline-block">
                {home.allNews}
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
