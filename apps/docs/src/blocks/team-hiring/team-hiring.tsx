import {
  type InstantLike,
  Link,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type Colleague,
  type OpenPlace,
  all as ourAll,
  facts as ourFacts,
  type labels as ourLabels,
  text,
} from "./team-hiring-data";
import { TeamHiringCount, TeamHiringPlaces } from "./team-hiring-places";

export interface TeamHiringProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  people?: readonly Colleague[];
  /** One whose last day is over is left out. */
  places?: readonly OpenPlace[];
  facts?: readonly { label: ReactNode; text?: ReactNode }[];
  /** The page with all jobs. */
  all?: { label: string; href: string } | null;
  /** Where people can write to you when no place is free. */
  note?: { label: string; href: string } | null;
  /** Where you are: a place closes at midnight there. */
  timeZone?: string;
  /** The time on your server, so that its HTML has no place that is closed. */
  now?: InstantLike;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** The people who are here, and among them the places where nobody sits yet. */
export function TeamHiring({
  title = text.title,
  description = text.description,
  people,
  places,
  facts = ourFacts,
  all = ourAll,
  note,
  timeZone,
  now,
  locale,
  labels,
  ...props
}: TeamHiringProps) {
  const free = { places, timeZone, now, locale, labels };
  return (
    <Section {...props}>
      <SectionHeader
        layout="split"
        className="@5xl/section:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)] @5xl/section:gap-x-8"
      >
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
        <SectionActions className="not-first:mt-4 @3xl/section:[[data-slot=section-description]+&]:mt-3">
          <TeamHiringCount {...free} note={note} />
        </SectionActions>
      </SectionHeader>
      <TeamHiringPlaces {...free} people={people} />
      {(facts.length > 0 || all) && (
        <div className="mt-16 flex flex-col items-start gap-8">
          {facts.length > 0 && (
            <dl className="grid w-full grid-cols-1 gap-x-8 @2xl:grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))]">
              {facts.map(({ label, text: words }, at) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: facts have no other name, and never move
                  key={at}
                  className="min-w-0 border-border border-t pt-4 pb-8"
                >
                  <dt className="font-semibold text-lg/6">{label}</dt>
                  {words && (
                    <dd className="mt-2 max-w-[42ch] text-pretty text-muted-foreground text-sm/6">
                      {words}
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          )}
          {all && (
            <Link
              href={all.href}
              standalone
              className="font-medium"
              icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
            >
              {all.label}
            </Link>
          )}
        </div>
      )}
    </Section>
  );
}
