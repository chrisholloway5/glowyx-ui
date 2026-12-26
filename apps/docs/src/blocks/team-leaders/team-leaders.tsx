import { cn } from "cn";
import {
  Link,
  PersonMedia,
  PersonName,
  PersonRole,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { CSSProperties, ReactNode } from "react";
import { type Leader, people as ourPeople, text } from "./team-leaders-data";

export interface TeamLeadersProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Two to four. */
  people?: readonly Leader[];
  /** Loads the first picture at once, for a page that begins with this section. */
  priority?: boolean;
}

/**
 * On a wide page every picture begins beside the last piece of the one before. That piece is a row of its own,
 * between the rows of the words: so nothing can lie over anything, however long the words are.
 */
const rowsFor = (count: number) => `0 ${Array(count).fill("auto").join(" 6rem ")} 0`;

/** A few people with a tall picture and a paragraph each, changing sides. */
export function TeamLeaders({
  title = text.title,
  description = text.description,
  people = ourPeople,
  priority = false,
  ...props
}: TeamLeadersProps) {
  return (
    <Section {...props}>
      <SectionHeader
        layout="split"
        className="@5xl/section:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)] @5xl/section:gap-x-8"
      >
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      {people.length > 0 && (
        <div
          className="grid grid-cols-1 gap-y-16 border-foreground border-t pt-8 @5xl:grid-cols-12 @5xl:grid-rows-(--rows) @5xl:gap-x-8 @5xl:gap-y-0"
          style={{ "--rows": rowsFor(people.length) } as CSSProperties}
        >
          {people.map((person, at) => (
            <article
              key={person.id}
              className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-6 @2xl:grid-cols-2 @2xl:items-center @5xl:col-span-full @5xl:[grid-row:var(--row)] @5xl:grid-cols-subgrid @5xl:grid-rows-subgrid"
              style={{ "--row": `${at * 2 + 1} / span 3` } as CSSProperties}
            >
              <Words person={person} isTurned={at % 2 === 1} />
              <PersonMedia
                person={selfOf(person)}
                ratio="3/4"
                priority={priority && at === 0}
                className={cn(
                  "w-full self-start @max-2xl:order-first @max-2xl:aspect-square @2xl:row-start-1 @5xl:col-span-5 @5xl:row-span-3",
                  at % 2 === 1 ? "@2xl:col-start-2 @5xl:col-start-8" : "@2xl:col-start-1",
                )}
              />
            </article>
          ))}
        </div>
      )}
    </Section>
  );
}

/** What the library knows of somebody, without our own texts and links. */
const selfOf = ({ id, name, role, picture, focalPoint }: Leader) => ({
  id,
  name,
  role,
  picture,
  focalPoint,
});

function Words({ person, isTurned }: { person: Leader; isTurned: boolean }) {
  const { words, said, about, links = [] } = person;
  const self = selfOf(person);
  const large =
    "mt-6 text-balance font-semibold text-2xl/8 tracking-[-0.02em] @2xl:text-3xl/9 @5xl:text-4xl/11";
  return (
    <div
      className={cn(
        "min-w-0 @2xl:row-start-1 @5xl:col-span-7 @5xl:row-start-2 @5xl:py-12",
        isTurned ? "@2xl:col-start-1" : "@2xl:col-start-2 @5xl:col-start-6",
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-border border-b pb-3">
        <PersonName person={self} className="wrap-anywhere min-w-0" />
        <PersonRole person={self} className="wrap-anywhere min-w-0" />
      </div>
      {words &&
        (said ? (
          <blockquote
            className={cn(
              large,
              "before:content-[open-quote] after:content-[close-quote] @5xl:before:ms-[-0.45em]",
            )}
          >
            {words}
          </blockquote>
        ) : (
          <p className={large}>{words}</p>
        ))}
      {about && (
        <div className="mt-5 flex max-w-[54ch] flex-col gap-4 text-pretty text-muted-foreground">
          {typeof about === "string" ? <p>{about}</p> : about}
        </div>
      )}
      {links.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
          {links.map(({ label, href }) => (
            <Link key={label} href={href} standalone className="font-medium">
              {label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
