import { cn } from "cn";
import { Section, SectionHeader, type SectionProps, SectionTitle } from "glowyx-ui";
import type { ReactNode } from "react";
import { promises as ourPromises, type StripPromise, text } from "./features-strip-data";

export interface FeaturesStripProps extends Omit<SectionProps, "title" | "children"> {
  /** The name of the section, for a screen reader. */
  title?: ReactNode;
  /** Shows the title above the promises too. */
  titled?: boolean;
  /** Three to five. */
  promises?: readonly StripPromise[];
  /** `framed` puts them in a box with a line around it. */
  look?: "plain" | "framed";
  /** On a phone two stand side by side, without their second lines, and take half the height. */
  compact?: boolean;
}

/**
 * How many stand side by side by the room there is, and the lines between those that do. No line is left
 * at the start of a row or at its end.
 */
const columns = {
  1: { list: "", item: "" },
  2: { list: "@2xl:grid-cols-2", item: "@2xl:not-first:border-s" },
  3: { list: "@2xl:grid-cols-3", item: "@2xl:not-first:border-s" },
  4: {
    list: "@2xl:grid-cols-2 @5xl:grid-cols-4",
    item: "@2xl:even:border-s @2xl:@max-5xl:nth-[n+3]:border-t @5xl:not-first:border-s",
  },
  5: {
    // Three, and two below them that share the width.
    list: "@2xl:grid-cols-6 @5xl:grid-cols-5",
    item: "@2xl:@max-5xl:col-span-2 @2xl:@max-5xl:nth-[n+4]:col-span-3 @2xl:@max-5xl:nth-[n+4]:border-t @2xl:nth-[2]:border-s @2xl:nth-[3]:border-s @2xl:nth-[5]:border-s @5xl:nth-[4]:border-s",
  },
} as const;

/** The space beside a line. What begins or ends a row stands level with the rest of the page. */
const plain = {
  1: "",
  2: "@2xl:not-first:ps-6 @2xl:not-last:pe-6",
  3: "@2xl:not-first:ps-5 @2xl:not-last:pe-5 @5xl:not-first:ps-8 @5xl:not-last:pe-8",
  4: "@2xl:odd:pe-6 @2xl:even:ps-6 @5xl:not-first:ps-6 @5xl:not-last:pe-6",
  5: "@2xl:nth-[2]:px-5 @2xl:nth-[3]:ps-5 @2xl:nth-[5]:ps-5 @2xl:nth-[1]:pe-5 @2xl:nth-[4]:pe-5 @5xl:not-first:ps-5 @5xl:not-last:pe-5",
} as const;

/** Three to five short promises in one line, such as the delivery, the returns and the help of a shop. */
export function FeaturesStrip({
  title = text.title,
  titled = false,
  promises = ourPromises,
  look = "plain",
  compact = false,
  spacing = "sm",
  className,
  ...props
}: FeaturesStripProps) {
  if (promises.length === 0) return null;
  const count = Math.min(5, promises.length) as 1 | 2 | 3 | 4 | 5;
  const framed = look === "framed";

  return (
    <Section
      spacing={spacing}
      className={cn(
        // It belongs to what stands above it, and is no higher than it has to be.
        spacing === "sm" && "[--glowyx-section-space:clamp(1.25rem,1rem+1vw,2rem)]",
        className,
      )}
      {...props}
    >
      {titled ? (
        <SectionHeader className="mb-5">
          <SectionTitle size="sm">{title}</SectionTitle>
        </SectionHeader>
      ) : (
        <SectionTitle className="sr-only">{title}</SectionTitle>
      )}
      <ul
        className={cn(
          "m-0 grid list-none p-0",
          compact ? "grid-cols-2 @2xl:grid-cols-1" : "grid-cols-1",
          framed && "rounded-xl border border-border bg-background",
          columns[count].list,
        )}
      >
        {promises.map((promise) => (
          <li
            key={promise.title}
            className={cn(
              "flex min-w-0 border-border",
              compact
                ? // An odd one at the end takes both places.
                  "@max-2xl:even:border-s @max-2xl:nth-[n+3]:border-t @max-2xl:odd:last:col-span-2"
                : "@max-2xl:not-first:border-t",
              columns[count].item,
              framed ? "px-4 py-1 @2xl:px-5 @2xl:py-2" : ["@2xl:py-1", plain[count]],
              compact && !framed && "@max-2xl:odd:pe-3 @max-2xl:even:ps-3",
            )}
          >
            <Words {...promise} compact={compact} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Words({ title, text, href, icon, compact }: StripPromise & { compact: boolean }) {
  const box = cn(
    "flex min-h-11 w-full min-w-0 items-start gap-3 py-3 text-foreground",
    compact && "@max-2xl:flex-col @max-2xl:gap-2",
  );
  const inside = (
    <>
      {icon && (
        <span
          aria-hidden="true"
          className="mt-px shrink-0 text-primary *:size-5.5 *:[stroke-width:1.75]"
        >
          {icon}
        </span>
      )}
      <span className="wrap-anywhere min-w-0">
        <strong
          className={cn(
            "block text-balance font-medium leading-snug",
            href &&
              "underline decoration-muted-foreground/50 underline-offset-4 group-hover/promise:decoration-current",
          )}
        >
          {title}
        </strong>
        {text && (
          <>
            {" "}
            <span
              className={cn(
                "mt-0.5 block text-muted-foreground text-sm leading-snug",
                compact && "@max-2xl:hidden",
              )}
            >
              {text}
            </span>
          </>
        )}
      </span>
    </>
  );
  if (!href) return <div className={box}>{inside}</div>;
  return (
    <a
      href={href}
      className={cn(
        "group/promise rounded-md no-underline focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2",
        box,
      )}
    >
      {inside}
    </a>
  );
}
