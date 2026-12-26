import { cn } from "cn";
import {
  CountUp,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { CSSProperties, ReactNode } from "react";
import { type Figure, figures as ourFigures, locale as ourLocale, text } from "./numbers-row-data";

export interface NumbersRowProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Two to five. Side by side, and on a phone one below the other. */
  figures?: readonly Figure[];
  align?: "start" | "center";
  /** Counts each number up once, when it comes into view. */
  animate?: boolean;
  /** The language of the numbers. */
  locale?: string;
}

interface Written {
  before: string;
  number: string;
  after: string;
  /** The whole of it in words, for a screen reader: "31 million", "6 minutes". */
  spoken: string;
  /** How a count arrives at the same number. Not there where a sign stands within it, as in "-€5". */
  count?: { value: number; format: Intl.NumberFormatOptions };
}

const isSign = (type: string) => /^(?:unit|percentSign|currency|literal)$/.test(type);

/** The number, and apart from it its currency or unit, which stands beside it in a smaller size. */
function write({ value, format = {} }: Figure, locale: string): Written {
  const formatter = new Intl.NumberFormat(locale, format);
  const parts = formatter.formatToParts(value);
  // "31 Mio." is one number, with the space in it.
  const own = parts.map(({ type }) => !isSign(type));
  const first = own.indexOf(true);
  const end = own.lastIndexOf(true) + 1;
  const say = (some: Intl.NumberFormatPart[]) => some.map((part) => part.value).join("");
  const number = say(parts.slice(first, end));
  const isCompact = format.notation === "compact";
  const { style, minimumFractionDigits, maximumFractionDigits } = formatter.resolvedOptions();
  const count = {
    value: style === "percent" ? value * 100 : value,
    format: {
      ...format,
      style: "decimal" as const,
      // A currency brings its own number of digits. A short number has none that are fixed.
      ...(!isCompact && { minimumFractionDigits, maximumFractionDigits }),
    },
  };
  const isSame = new Intl.NumberFormat(locale, count.format).format(count.value) === number;
  return {
    before: say(parts.slice(0, first)),
    number,
    after: say(parts.slice(end)),
    spoken: new Intl.NumberFormat(locale, {
      ...format,
      ...(format.unit && { unitDisplay: "long" }),
      ...(isCompact && { compactDisplay: "long" }),
    }).format(value),
    ...(isSame && { count }),
  };
}

/** About how wide it is, in the size of its letters. What stands beside the number has half that size. */
const widthOf = ({ before, number, after }: Written) =>
  Array.from(number).length * 0.58 + Array.from(before + after).length * 0.32;

/** The label and the number side by side with a line above, for a phone. */
const row =
  "grid grid-cols-[minmax(0,1fr)_auto] content-start items-baseline gap-x-6 border-border py-4 not-first:border-t";

/** The number above its label, with a line at the side. All notes begin in one line. */
const column = {
  tablet:
    "@2xl:row-span-3 @2xl:grid-cols-1 @2xl:grid-rows-subgrid @2xl:gap-x-0 @2xl:border-t-0! @2xl:py-0",
  desktop:
    "@5xl:row-span-3 @5xl:grid-cols-1 @5xl:grid-rows-subgrid @5xl:gap-x-0 @5xl:border-t-0! @5xl:py-0",
};
const place = {
  tablet: ["@2xl:col-start-1 @2xl:row-start-1", "@2xl:row-start-2 @2xl:mt-4", "@2xl:row-start-3"],
  desktop: ["@5xl:col-start-1 @5xl:row-start-1", "@5xl:row-start-2 @5xl:mt-4", "@5xl:row-start-3"],
};

/**
 * `--figure-room` is what a number may take: less than half of a phone, and later its column. It is worked
 * out from the width of the section, so nothing has to be measured.
 */
const layouts = {
  2: {
    from: "tablet",
    list: "@2xl:grid-cols-2 @2xl:[--figure-room:calc(50cqi-5rem)]",
    side: "@2xl:not-first:border-s @2xl:not-first:ps-10",
  },
  3: {
    from: "tablet",
    list: "@2xl:grid-cols-3 @2xl:[--figure-room:calc(33cqi-4rem)] @5xl:[--figure-room:calc(min(100cqi,72rem)/3-5rem)]",
    side: "@2xl:not-first:border-s @2xl:not-first:ps-6 @5xl:not-first:ps-10",
  },
  4: {
    from: "tablet",
    list: "@2xl:grid-cols-2 @2xl:[--figure-room:calc(50cqi-5rem)] @5xl:grid-cols-4 @5xl:[--figure-room:calc(min(100cqi,72rem)/4-4rem)]",
    side: "@2xl:@max-5xl:nth-[n+3]:mt-10 @2xl:even:border-s @2xl:even:ps-8 @5xl:not-first:border-s @5xl:not-first:ps-8",
  },
  5: {
    from: "desktop",
    list: "@5xl:grid-cols-5 @5xl:[--figure-room:calc(min(100cqi,72rem)/5-3rem)]",
    side: "@5xl:not-first:border-s @5xl:not-first:ps-6",
  },
} as const;

/** Two to five large figures in one row, each with what it counts. */
export function NumbersRow({
  title = text.title,
  description,
  figures = ourFigures,
  align = "start",
  animate = false,
  locale = ourLocale,
  ...props
}: NumbersRowProps) {
  const written = figures.map((figure) => ({ ...figure, ...write(figure, locale) }));
  const widest = Math.max(1, ...written.map(widthOf));
  const { from, list, side } = layouts[Math.min(5, Math.max(2, figures.length)) as 2 | 3 | 4 | 5];
  const [amount, label, note] = place[from];
  const centred =
    align === "center" && (from === "tablet" ? "@2xl:text-center" : "@5xl:text-center");
  return (
    <Section spacing="sm" {...props}>
      {(title || description) && (
        <SectionHeader align={align}>
          {title && <SectionTitle size="sm">{title}</SectionTitle>}
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
      )}
      <dl
        className={cn("grid grid-cols-1 [--figure-room:42cqi]", list)}
        style={{ "--figure-widest": Math.round(widest * 100) / 100 } as CSSProperties}
      >
        {written.map((figure) => (
          <div
            key={figure.label}
            className={cn(row, column[from], side, centred, centred && "@2xl:px-4!")}
          >
            <dt className={cn("min-w-0 text-pretty", label)}>{figure.label}</dt>
            <dd
              className={cn(
                "row-span-2 row-start-1 wrap-anywhere text-end font-medium tracking-[-0.03em]",
                // All of them have one size: the largest at which the widest still fits.
                "text-[max(1.25rem,min(1.875rem,var(--figure-room)/var(--figure-widest)))] leading-none",
                from === "tablet"
                  ? "col-start-2 @2xl:row-span-1 @2xl:text-start @2xl:text-[max(1.25rem,min(4rem,var(--figure-room)/var(--figure-widest)))]"
                  : "col-start-2 @5xl:row-span-1 @5xl:text-start @5xl:text-[max(1.25rem,min(4rem,var(--figure-room)/var(--figure-widest)))]",
                amount,
                centred,
              )}
            >
              <Amount {...figure} animate={animate} locale={locale} />
            </dd>
            {figure.note && (
              <dd className={cn("col-start-1 mt-1 text-muted-foreground text-sm", note)}>
                {figure.note}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </Section>
  );
}

/** What is written, and beside it what is read out, if a short form stands for a long one. */
function Amount({
  before,
  number,
  after,
  spoken,
  count,
  animate,
  locale,
}: Written & { animate: boolean; locale: string }) {
  const sign = (words: string) =>
    words && (
      <span className="text-[0.5em] text-muted-foreground tracking-normal" suppressHydrationWarning>
        {words}
      </span>
    );
  const drawn = (
    // The language of the number says which way it goes, and not the page.
    <bdi suppressHydrationWarning>
      {sign(before)}
      {animate && count ? <CountUp {...count} locale={locale} /> : number}
      {sign(after)}
    </bdi>
  );
  if (spoken === before + number + after) return drawn;
  return (
    <>
      <span className="sr-only select-none" suppressHydrationWarning>
        {spoken}
      </span>
      <span aria-hidden="true">{drawn}</span>
    </>
  );
}
