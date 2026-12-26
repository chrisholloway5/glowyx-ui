import { cn } from "cn";
import { Link, Section, SectionEyebrow, type SectionProps, SectionTitle } from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import {
  type ExplainedFigure,
  figures as ourFigures,
  labels as ourLabels,
  link as ourLink,
  locale as ourLocale,
  story as ourStory,
  text,
} from "./numbers-split-data";

export interface NumbersSplitProps extends Omit<SectionProps, "title" | "children"> {
  eyebrow?: ReactNode;
  title?: ReactNode;
  /** The paragraphs beside the figures. */
  story?: readonly ReactNode[];
  link?: { label: string; href: string } | null;
  /** Stands under the words: an `img`, or your framework's image. */
  picture?: ReactNode;
  /** The first is the main one. The others stand two by two below it. */
  figures?: readonly ExplainedFigure[];
  /** `false` gives all figures one size, for four that weigh the same. */
  lead?: boolean;
  /** The language of the numbers. */
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** A few figures with a sentence each, beside the words that say why these are counted. */
export function NumbersSplit({
  eyebrow,
  title = text.title,
  story = ourStory,
  link = ourLink,
  picture,
  figures = ourFigures,
  lead = true,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: NumbersSplitProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isLed = lead && figures.length % 2 === 1;
  const written = figures.map((figure) => write(figure, locale, labels));
  const widest = Math.max(0, ...written.map((one, at) => (isLed && at === 0 ? 0 : one.widest)));
  const { columns, last } = pairs.find(({ upTo }) => widest <= upTo) ?? alone;
  return (
    <Section {...props}>
      <div className="grid grid-cols-1 gap-x-8 gap-y-12 @5xl:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col items-start *:max-w-full @5xl:pe-8">
          {eyebrow && <SectionEyebrow>{eyebrow}</SectionEyebrow>}
          <SectionTitle>{title}</SectionTitle>
          {story.length > 0 && (
            <div className="mt-6 flex max-w-[54ch] flex-col gap-4 text-pretty text-muted-foreground">
              {story.map((paragraph, at) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: paragraphs have no other name, and never move
                <p key={at}>{paragraph}</p>
              ))}
            </div>
          )}
          {link && (
            <Link
              href={link.href}
              standalone
              className="mt-6 font-medium"
              icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
            >
              {link.label}
            </Link>
          )}
          {picture && (
            <div className="mt-10 aspect-4/3 w-full overflow-hidden rounded-xl bg-muted *:size-full *:object-cover @5xl:mt-auto">
              {picture}
            </div>
          )}
        </div>
        {figures.length > 0 && (
          <dl
            className={cn("grid grid-cols-1 content-start gap-x-5 @2xl:gap-x-8", rooms, columns)}
            suppressHydrationWarning
          >
            {figures.map((figure, at) => (
              <Figure
                key={figure.label}
                figure={figure}
                written={written[at] as Written}
                last={last}
                large={isLed && at === 0}
                // Of an odd number, one would stand alone in half of a row.
                wide={figures.length % 2 === 1 && at === (isLed ? 0 : figures.length - 1)}
                unknown={labels.unknown}
              />
            ))}
          </dl>
        )}
      </div>
    </Section>
  );
}

/** How wide the figures are together, and one of two: the section without its edges and the gap. */
const rooms = [
  "[--room:calc(100cqi_-_2*var(--glowyx-container-side,0rem))]",
  "@5xl:[--room:calc(min(100cqi_-_2*var(--glowyx-container-side,0rem),72rem)*0.5833_-_0.84rem)]",
  "[--half:calc(var(--room)/2_-_0.625rem)] @2xl:[--half:calc(var(--room)/2_-_1rem)]",
];

/** From which width of the section two stand beside each other: the longest number, in rem, has room in one half. */
const pairs = [
  { upTo: 9, columns: "@[21.25rem]:grid-cols-2", last: "@[21.25rem]:nth-last-[-n+2]:pb-0" },
  { upTo: 10.5, columns: "@[24.25rem]:grid-cols-2", last: "@[24.25rem]:nth-last-[-n+2]:pb-0" },
  { upTo: 18.5, columns: "@2xl:grid-cols-2", last: "@2xl:nth-last-[-n+2]:pb-0" },
] as const;
const alone = { columns: "", last: "" };

interface Written {
  before: string;
  /** Nothing, when it isn't known. */
  number: string;
  after: string;
  /** About how wide it is, in ems of the number. What stands beside it has two fifths of its size. */
  widest: number;
}

/** The number, and apart from it its currency or unit, which is written smaller. */
function write(
  { value, of: whole, format }: ExplainedFigure,
  locale: string,
  labels: typeof ourLabels,
): Written {
  if (value === null) return { before: "", number: "", after: "", widest: 0 };
  const numbers = new Intl.NumberFormat(locale, format);
  const parts = numbers.formatToParts(value);
  const isSign = ({ type }: Intl.NumberFormatPart) =>
    /^(?:unit|percentSign|currency|literal|compact)$/.test(type);
  // A minus stays with the digits, unless the currency stands between the two.
  const digits = parts.findIndex(({ type }) => /^(?:integer|infinity|nan)$/.test(type));
  const first = /^(?:minus|plus)Sign$/.test(parts[digits - 1]?.type ?? "") ? digits - 1 : digits;
  const rest = parts.slice(first).findIndex(isSign);
  const last = rest < 0 ? parts.length : first + rest;
  const say = (some: Intl.NumberFormatPart[]) => some.map((part) => part.value).join("");
  const before = say(parts.slice(0, first));
  const number = say(parts.slice(first, last));
  const after =
    whole === undefined ? say(parts.slice(last)) : ` ${labels.of(numbers.format(whole))}`;
  const widest = Array.from(number).length * 0.6 + Array.from(before + after).length * 0.6 * 0.4;
  return { before, number, after, widest };
}

function Figure({
  figure: { label, text: words },
  written: { before, number, after, widest },
  last,
  large,
  wide,
  unknown,
}: {
  figure: ExplainedFigure;
  written: Written;
  last: string;
  large: boolean;
  wide: boolean;
  unknown: string;
}) {
  return (
    <div
      className={cn(
        "row-span-3 grid grid-cols-1 grid-rows-subgrid gap-y-0 border-border border-t pt-5 pb-10 last:pb-0",
        last,
        wide && "col-span-full",
        large && "border-foreground @5xl:not-last:pb-12!",
      )}
      style={widest ? ({ "--widest": widest.toFixed(2) } as CSSProperties) : undefined}
      suppressHydrationWarning
    >
      <dt className={cn("row-start-2 mt-3 text-pretty font-medium", large && "mt-4 text-xl/7")}>
        {label}
      </dt>
      <dd
        className={cn(
          "wrap-anywhere row-start-1 min-w-0 self-baseline",
          !number && "text-muted-foreground text-xl/7",
          number && "font-semibold tabular-nums tracking-[-0.04em]",
          // As large as the page allows, and never wider than its own column.
          number &&
            (large
              ? "text-[length:clamp(1rem,min(4rem+8cqi,var(--room)/var(--widest)),10rem)] leading-[0.9]"
              : "text-[length:clamp(1rem,min(2.5rem+0.6cqi,var(--half)/var(--widest)),3.25rem)] leading-none"),
        )}
      >
        {number ? (
          // The language of the number says which way it goes, and not the page.
          <bdi suppressHydrationWarning>
            <Sign>{before}</Sign>
            {number}
            <Sign>{after}</Sign>
          </bdi>
        ) : (
          unknown
        )}
      </dd>
      {words && (
        <dd className="row-start-3 mt-1.5 max-w-[42ch] text-pretty text-muted-foreground text-sm/6">
          {words}
        </dd>
      )}
    </div>
  );
}

function Sign({ children }: { children: string | undefined }) {
  if (!children) return null;
  // Beside a very long number on a phone, two fifths of its size would be too small to read.
  return (
    <span
      className="font-medium text-[length:max(0.4em,0.625rem)] tracking-normal"
      suppressHydrationWarning
    >
      {children}
    </span>
  );
}
