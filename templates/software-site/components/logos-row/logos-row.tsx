import { cn } from "cn";
import { Badge, Link, Section, type SectionProps } from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { type CustomerLogo, labels as ourLabels, logos as ourLogos, text } from "./logos-row-data";

export interface LogosRowProps extends Omit<SectionProps, "title" | "children"> {
  /** The sentence that says who they are. It names the list. */
  title?: ReactNode;
  logos?: readonly CustomerLogo[];
  /** Where the sentence stands: above the marks, or at the start beside two rows of them. */
  look?: "above" | "beside";
  /** Follows the sentence, such as "How they use it". */
  link?: { label: string; href: string } | null;
  labels?: Partial<typeof ourLabels>;
}

/** A quiet row of customers' marks. It has little space of its own: it belongs to what stands above it. */
export function LogosRow({
  title = text.title,
  logos = ourLogos,
  look = "above",
  link = null,
  labels: ownLabels,
  ...props
}: LogosRowProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const titleId = useId();
  const beside = look === "beside";
  // Up to six stand in one row. More make two rows of the same length.
  const oneRow = logos.length <= 6 && !beside;

  return (
    <Section spacing="sm" {...props}>
      <div
        className={cn(
          "flex flex-col gap-7",
          beside && "@5xl:flex-row @5xl:items-center @5xl:gap-20",
        )}
      >
        <div
          className={cn(
            "flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-center text-sm",
            beside && "@5xl:max-w-48 @5xl:shrink-0 @5xl:justify-start @5xl:text-start",
          )}
        >
          <p id={titleId} className="min-w-0 text-balance text-muted-foreground">
            {title}
          </p>
          {/* No SampleNotice: whoever copies this row would get all the files of the quotes with it. */}
          {logos.some(({ sample }) => sample) && <Badge variant="outline">{labels.sample}</Badge>}
          {link && (
            <Link
              href={link.href}
              standalone
              variant="quiet"
              icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
              className="font-medium"
            >
              {link.label}
            </Link>
          )}
        </div>
        <ul
          aria-labelledby={titleId}
          className={cn(
            // Each row is centred, so an odd mark stands in the middle of the last one. On a phone a row takes as
            // many as fit: in columns a long name would be cut there.
            "wrap-anywhere flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-6 gap-y-3 text-muted-foreground @2xl:gap-x-0",
            // Five and more fill the width. Fewer would lose each other in it.
            oneRow &&
              (logos.length > 4
                ? "@5xl:flex-nowrap @5xl:justify-between @5xl:gap-x-6"
                : "@5xl:flex-nowrap @5xl:gap-x-20"),
            beside && "@5xl:gap-y-6",
          )}
        >
          {logos.map(({ name, logo, href }) => (
            <li
              key={name}
              className={cn(
                "flex min-w-0 justify-center @2xl:px-2",
                // Three in a row, or four: whichever leaves no mark alone in the last one.
                logos.length % 3 === 0 || logos.length === 5 ? "@2xl:basis-1/3" : "@2xl:basis-1/4",
                oneRow && "@5xl:basis-auto @5xl:px-0",
              )}
            >
              {href ? (
                <a
                  href={href}
                  className="flex min-h-11 min-w-0 items-center rounded-md px-2 outline-offset-2 transition-colors hover:text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring motion-reduce:transition-none"
                >
                  {logo}
                  <span className="sr-only">, {labels.leadsTo}</span>
                </a>
              ) : (
                <div className="flex min-h-11 min-w-0 items-center">{logo}</div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
