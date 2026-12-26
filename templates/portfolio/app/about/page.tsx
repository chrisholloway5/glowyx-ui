import { cn } from "cn";
import { DescriptionList, Link, Section } from "glowyx-ui";
import { Hang, hang } from "@/components/hang";
import { PrintButton } from "@/components/print-button";
import { ProjectPicture } from "@/components/project-picture";
import { life, sentence, spans, story } from "@/content/life";
import { desk, projects } from "@/content/projects";
import { pages, site } from "@/content/site";
import { words } from "@/content/words";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.about);

/** On paper the margin is narrower, and stays beside the text. */
const row = cn(hang, "print:grid-cols-[8.5rem_minmax(0,1fr)] print:gap-x-8");

export default function About() {
  return (
    <>
      <Hang
        margin={
          <h1 className="font-semibold text-lg tracking-tight lg:pt-3">{pages.about.title}</h1>
        }
      >
        <p className="display text-[clamp(2.125rem,1.1rem+4.4vw,5.25rem)]">{sentence}</p>
      </Hang>

      <Section width="xl" spacing="sm">
        <figure className={hang}>
          <ProjectPicture
            picture={desk}
            first
            sizes="(min-width: 90rem) 1100px, (min-width: 64rem) 76vw, 94vw"
            className="w-full lg:col-start-2"
          />
          <figcaption className="note text-pretty lg:col-start-1 lg:row-start-1 lg:self-end">
            {desk.caption}
          </figcaption>
        </figure>
      </Section>

      <Section width="xl">
        <div id="life">
          {/* The head of the printed sheet. On the screen the site has all of it already. */}
          <div className="hidden print:mb-8 print:block">
            <p className="display text-4xl">{site.name}</p>
            <p className="mt-2">
              {site.trade}, {site.place}
              <br />
              {site.email}
              <br />
              {new URL(site.url).host}
            </p>
          </div>

          <div className={row}>
            <h2 className="note pt-1">{words.inShort}</h2>
            <div className="grid max-w-[42rem] gap-5 text-lg leading-relaxed print:gap-3 print:text-sm">
              {story.map((text) => (
                <p key={text} className="text-pretty">
                  {text}
                </p>
              ))}
            </div>
          </div>

          <div className="mt-16 grid gap-14 sm:mt-24 print:mt-8 print:gap-8">
            {life.map(({ title, stations }) => (
              <section key={title}>
                <div className={row}>
                  <h2 className="font-semibold text-2xl tracking-tight lg:col-start-2 print:col-start-2 print:text-lg">
                    {title}
                  </h2>
                </div>
                <ol className="mt-5 border-border border-t print:mt-2">
                  {stations.map(({ years, what, where, text }) => (
                    <li
                      key={`${years} ${what}`}
                      className={cn(
                        row,
                        "break-inside-avoid gap-y-1 border-border border-b py-5 print:py-2.5",
                      )}
                    >
                      <p className="note pt-0.5">{years}</p>
                      <div className="max-w-[42rem]">
                        <h3 className="font-sans font-semibold text-lg print:text-sm">{what}</h3>
                        <p className="text-muted-foreground print:text-sm">{where}</p>
                        {text && (
                          <p className="mt-2 text-pretty print:mt-1 print:text-sm">{text}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
            {/* On the screen they have pages of their own. */}
            <section className="hidden print:block">
              <div className={row}>
                <h2 className="col-start-2 font-semibold text-lg tracking-tight">
                  {words.chosenWorks}
                </h2>
              </div>
              <ul className="mt-2 border-border border-t">
                {projects.map(({ id, title, what, year, facts }) => (
                  <li
                    key={id}
                    className={cn(row, "break-inside-avoid border-border border-b py-2")}
                  >
                    <p className="note pt-0.5">{year}</p>
                    <p className="text-sm">
                      <strong className="font-semibold">{title}</strong>, {what.toLowerCase()}
                      {facts[0] && `, ${words.worksFor} ${facts[0].value}`}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <div className={cn(hang, "mt-8")}>
          <div className="lg:col-start-2">
            <PrintButton area="life" title={`${site.name}, ${site.trade.toLowerCase()}`}>
              {words.print}
            </PrintButton>
          </div>
        </div>
      </Section>

      <Hang margin={<h2 className="note lg:pt-3">{words.howLong}</h2>}>
        <DescriptionList
          layout="side"
          lines
          termWidth="12rem"
          items={spans.map(({ what, long, how }) => ({
            id: what,
            term: what,
            value: (
              <>
                <span className="font-semibold text-foreground">{long}</span>
                <br />
                {how}
              </>
            ),
          }))}
        />
        <p className="mt-8">
          <Link href={pages.contact.href} standalone>
            {words.ask}
          </Link>
        </p>
      </Hang>
    </>
  );
}
