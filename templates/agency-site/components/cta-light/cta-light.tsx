import { cn } from "cn";
import {
  BackdropLayer,
  buttonVariants,
  MotionScope,
  PauseMotionButton,
  Section,
  SectionPanel,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  action as ourAction,
  labels as ourLabels,
  light as ourLight,
  text,
} from "./cta-light-data";

export interface CtaLightProps extends Omit<SectionProps, "title" | "children"> {
  /** The small line on top. */
  eyebrow?: ReactNode;
  title?: ReactNode;
  action?: { label: string; href: string };
  /** What moves behind the words: one of the library's backgrounds. `null` for a light that stands still. */
  light?: ReactNode;
  labels?: Partial<typeof ourLabels>;
}

/** The end of a page as a poster: dark in both modes, with light that moves behind one large sentence. */
export function CtaLight({
  eyebrow = text.eyebrow,
  title = text.title,
  action = ourAction,
  light = ourLight,
  labels: ownLabels,
  ...props
}: CtaLightProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isLong = typeof title === "string" && title.length > 60;
  return (
    <Section {...props}>
      <MotionScope>
        <SectionPanel
          tone="inverse"
          size="lg"
          bleed
          className="flex min-h-[26rem] flex-col justify-end gap-16 @5xl/section:min-h-[34rem]"
        >
          <BackdropLayer
            className={cn(
              "print:hidden forced-colors:hidden",
              !light &&
                "bg-[radial-gradient(70%_110%_at_85%_0%,color-mix(in_oklab,var(--primary)_45%,transparent),transparent)]",
            )}
          >
            {light}
          </BackdropLayer>
          {(eyebrow || light) && (
            <div className="mb-auto flex min-h-10 min-w-0 items-start justify-between gap-6">
              {eyebrow && (
                <p className="min-w-0 max-w-[36ch] text-balance pt-2 font-medium">{eyebrow}</p>
              )}
              {light && (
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
          )}
          <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-12 gap-y-8">
            <SectionTitle
              size="lg"
              className={cn(
                "min-w-0 grow basis-96 tracking-[-0.03em] @max-2xl:basis-full",
                isLong
                  ? "max-w-[24ch]"
                  : "max-w-[12ch] text-[length:calc(clamp(2.5rem,1.5rem+5.4cqi,5.5rem)*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(1.05+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))]",
              )}
            >
              {title}
            </SectionTitle>
            <a
              href={action.href}
              className={cn(
                buttonVariants({ size: "lg" }),
                "@max-2xl:h-auto @max-2xl:min-h-11 @max-2xl:max-w-full @max-2xl:wrap-anywhere @max-2xl:whitespace-normal @max-2xl:py-2 @max-2xl:text-center",
              )}
            >
              {action.label}
            </a>
          </div>
        </SectionPanel>
      </MotionScope>
    </Section>
  );
}
