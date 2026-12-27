import { cn } from "cn";
import {
  buttonVariants,
  Link,
  LinkArea,
  LinkOverlay,
  SampleNotice,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import {
  labels as ourLabels,
  more as ourMore,
  stories as ourStories,
  type Story,
  text,
} from "./testimonials-cases-data";

export interface TestimonialsCasesProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  stories?: readonly Story[];
  more?: { label: string; href: string } | null;
  /**
   * Links that choose a trade, such as "/stories?trade=schools". The page that they lead to passes the
   * `stories` of that trade, and marks its link as `current`.
   */
  filters?: readonly { label: string; href: string; current?: boolean }[];
  labels?: Partial<typeof ourLabels>;
}

type Shape = "large" | "small" | "half" | "wide";

interface Place {
  shape: Shape;
  /** The first line of the wide page's grid that it stands in. */
  row: number;
  /** Large ones stand at the start and at the end in turn. */
  isTurned: boolean;
}

/**
 * Three stories make a picture: a large card and two beside it. In every second three the last is the
 * large one, at the other side, so that the eye and the Tab key go the same way. Two that are left share
 * the row, and one alone takes all of it: no row has a hole.
 */
function placeOf(at: number, count: number): Place {
  const three = Math.floor(at / 3);
  const inThree = Math.min(3, count - three * 3);
  const isTurned = three % 2 === 1;
  const nth = at % 3;
  const row = three * 2 + 1;
  if (inThree === 1) return { shape: "wide", row, isTurned };
  if (inThree === 2) return { shape: "half", row, isTurned };
  if (nth === (isTurned ? 2 : 0)) return { shape: "large", row, isTurned };
  return { shape: "small", row: row + (nth === (isTurned ? 1 : 2) ? 1 : 0), isTurned };
}

const places: Readonly<Record<Shape, string>> = {
  large: "@2xl:col-span-2 @5xl:col-span-7 @5xl:row-span-2",
  small: "@5xl:col-span-5",
  half: "@5xl:col-span-6",
  wide: "@2xl:col-span-2 @5xl:col-span-12",
};

function Card({ story, place, labels }: { story: Story; place: Place; labels: typeof ourLabels }) {
  const { href, title, customer, about, result, picture, sample } = story;
  const { shape } = place;
  const isLarge = shape === "large" || shape === "wide";
  // Below a picture the result stands beside the title. Without one it goes to the card's foot.
  const isBeside = shape === "large" && Boolean(picture && result);
  return (
    <LinkArea
      render={<article />}
      className={cn(
        "group/story flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground transition-colors duration-150 hover:border-foreground/25 motion-reduce:transition-none",
        shape === "wide" && "@5xl:flex-row",
      )}
    >
      {picture && (
        <div
          className={cn(
            "aspect-video shrink-0 overflow-hidden bg-muted *:size-full *:object-cover",
            // Beside the large card its picture is enough: two more would shout it down.
            shape === "small" && "@5xl:hidden",
            shape === "large" &&
              "@2xl:aspect-2/1 @5xl:aspect-auto @5xl:min-h-72 @5xl:shrink @5xl:grow @5xl:basis-0",
            shape === "wide" && "@2xl:aspect-2/1 @5xl:aspect-auto @5xl:min-h-80 @5xl:w-1/2",
          )}
        >
          {picture}
        </div>
      )}
      <div
        className={cn(
          "flex min-w-0 flex-col gap-5 p-5 @2xl:p-6",
          !isBeside && "grow",
          shape === "wide" && "@5xl:p-8",
        )}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
          <span className="min-w-0 max-w-full text-foreground">
            <span className="sr-only">{labels.customer}: </span>
            {customer}
          </span>
          <span className="min-w-0">{about}</span>
          {sample && <SampleNotice className="@5xl:ms-auto">{labels.sample}</SampleNotice>}
        </div>
        <div
          className={cn(
            "flex min-w-0 grow flex-col justify-between gap-5",
            isBeside && "@2xl:grid @2xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @2xl:gap-10",
          )}
        >
          <SectionItemTitle size={isLarge ? "lg" : "md"}>
            <LinkOverlay href={href} variant="quiet" tone="default">
              {title}
            </LinkOverlay>
          </SectionItemTitle>
          {result && (
            <p
              className={cn(
                "min-w-0 border-border border-t pt-4",
                isBeside && "@2xl:border-t-0 @2xl:border-s @2xl:ps-6 @2xl:pt-0",
              )}
            >
              <span className="block font-semibold text-3xl/tight tracking-tight">
                {result.value}
              </span>{" "}
              <span className="mt-1 block text-pretty text-muted-foreground text-sm">
                {result.label}
              </span>
            </p>
          )}
        </div>
      </div>
    </LinkArea>
  );
}

/** Stories of customers as cards: who they are, what was done, one result, and the way to the whole story. */
export function TestimonialsCases({
  title = text.title,
  description = text.description,
  stories = ourStories,
  more = ourMore,
  filters = [],
  labels: ownLabels,
  ...props
}: TestimonialsCasesProps) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <Section {...props}>
      <SectionHeader layout="split">
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
        {more && (
          <SectionActions>
            <Link
              href={more.href}
              standalone
              variant="quiet"
              icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
            >
              {more.label}
            </Link>
          </SectionActions>
        )}
      </SectionHeader>
      {filters.length > 0 && (
        <nav aria-label={labels.filters} className="mb-6">
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {filters.map(({ label, href, current }) => (
              <li key={label} className="min-w-0 max-w-full">
                <a
                  href={href}
                  aria-current={current ? "true" : undefined}
                  className={cn(
                    buttonVariants({ variant: current ? "default" : "outline", size: "sm" }),
                    "h-auto min-h-8 max-w-full whitespace-normal py-1",
                  )}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 @2xl:grid-cols-2 @5xl:grid-cols-12 @5xl:gap-6">
        {stories.map((story, at) => {
          const place = placeOf(at, stories.length);
          const atEnd =
            (place.shape === "large" && place.isTurned) ||
            (place.shape === "small" && !place.isTurned);
          return (
            <li
              key={story.href}
              style={{ "--row": place.row } as CSSProperties}
              className={cn(
                "min-w-0 @5xl:row-start-(--row)",
                places[place.shape],
                place.shape === "large" && atEnd && "@5xl:col-start-6",
                place.shape === "small" && (atEnd ? "@5xl:col-start-8" : "@5xl:col-start-1"),
              )}
            >
              <Card story={story} place={place} labels={labels} />
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
