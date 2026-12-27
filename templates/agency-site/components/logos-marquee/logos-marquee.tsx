import { cn } from "cn";
import {
  Badge,
  ContainerBleed,
  Marquee,
  MotionScope,
  PauseMotionButton,
  Section,
  type SectionProps,
} from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  type MovingLogo,
  labels as ourLabels,
  logos as ourLogos,
  text,
} from "./logos-marquee-data";

export interface LogosMarqueeProps extends Omit<SectionProps, "title" | "children"> {
  /** The sentence that says who they are. It names the list. */
  title?: ReactNode;
  /** Fewer than five stand still, since the same mark twice in view looks poor. */
  logos?: readonly MovingLogo[];
  /** Two need ten marks. The second goes the other way. */
  rows?: 1 | 2;
  /** How fast they go: `2` is twice as fast. */
  speed?: number;
  /** Runs from one edge of the window to the other, and not only over the text's width. */
  bleed?: boolean;
  labels?: Partial<typeof ourLabels>;
}

/** The fewest marks that fill a row which moves. */
const least = 5;

/** Clients' marks that glide past between two lines, with a button that stops them. */
export function LogosMarquee({
  title = text.title,
  logos = ourLogos,
  rows = 1,
  speed = 1,
  bleed = true,
  labels: ownLabels,
  ...props
}: LogosMarqueeProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const titleId = useId();
  const moves = logos.length >= least;
  const half = Math.ceil(logos.length / 2);
  const parted =
    rows === 2 && logos.length >= 2 * least ? [logos.slice(0, half), logos.slice(half)] : [logos];

  return (
    <Section spacing="sm" {...props}>
      <MotionScope>
        <div className="mb-5 flex min-h-10 min-w-0 items-center gap-4">
          <p id={titleId} className="min-w-0 text-balance font-medium">
            {title}
          </p>
          {/* No SampleNotice: whoever copies this row would get all the files of the quotes with it. */}
          {logos.some(({ sample }) => sample) && <Badge variant="outline">{labels.sample}</Badge>}
          {moves && (
            <PauseMotionButton
              iconOnly
              variant="outline"
              size="md"
              pauseLabel={labels.stop}
              resumeLabel={labels.start}
              className="ms-auto shrink-0 rounded-full"
            />
          )}
        </div>
        <ContainerBleed
          reach={bleed ? "screen" : "gutter"}
          className={cn("border-foreground border-y", !bleed && "mx-0")}
        >
          {moves ? (
            parted.map((row, at) => (
              <Marquee
                key={at === 0 ? "first" : "second"}
                role="list"
                aria-labelledby={titleId}
                speed={speed}
                reverse={at === 1}
                gap={0}
                fade={bleed ? 96 : 64}
                className={cn("py-0", at === 1 && "border-border border-t")}
              >
                {row.map((one) => (
                  // biome-ignore lint/a11y/useSemanticElements: as said above
                  <div key={one.name} role="listitem" className={item}>
                    <Mark {...one} leadsTo={labels.leadsTo} />
                  </div>
                ))}
              </Marquee>
            ))
          ) : (
            <ul
              aria-labelledby={titleId}
              className={cn("flex flex-wrap", bleed && "mx-auto max-w-(--glowyx-width-page,72rem)")}
            >
              {logos.map((one) => (
                <li key={one.name} className={item}>
                  <Mark {...one} leadsTo={labels.leadsTo} />
                </li>
              ))}
            </ul>
          )}
        </ContainerBleed>
      </MotionScope>
    </Section>
  );
}

/** Where nothing moves the marks stand in several rows, closer together. */
const item =
  "flex min-h-24 min-w-0 items-center px-6 @2xl:min-h-28 @2xl:px-10 motion-reduce:min-h-16 @max-2xl:motion-reduce:px-3";

function Mark({ logo, href, leadsTo }: MovingLogo & { leadsTo: string }) {
  if (!href) return logo;
  return (
    <a
      href={href}
      className="flex min-h-11 min-w-0 items-center rounded-md outline-ring outline-offset-4 transition-colors hover:text-primary focus-visible:outline-(length:--glowyx-ring-width,3px) motion-reduce:transition-none"
    >
      {logo}
      <span className="sr-only">, {leadsTo}</span>
    </a>
  );
}
