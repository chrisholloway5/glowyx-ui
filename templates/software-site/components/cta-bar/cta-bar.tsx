import { cn } from "cn";
import {
  buttonVariants,
  Section,
  SectionActions,
  SectionDescription,
  SectionPanel,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { type BarLink, text } from "./cta-bar-data";

export interface CtaBarProps extends Omit<SectionProps, "title" | "children"> {
  /**
   * `lines` stands between two hairlines, `band` has a ground from edge to edge, muted unless `tone`
   * says another, and `card` is a box.
   */
  look?: "lines" | "band" | "card";
  title?: ReactNode;
  description?: ReactNode;
  action?: BarLink;
  /** The other way, such as a phone number, or `null` for none. */
  secondAction?: BarLink | null;
  /** Stands in the buttons' place, such as a form with one field. */
  children?: ReactNode;
}

const frames = {
  lines: "border-y border-border py-8 @2xl:py-10",
  band: "",
  card: "",
};

/**
 * Beside a title and a sentence of one line each the buttons stand in the middle. Beside more than that they
 * keep to the first line: the space above them, at most 0.75rem, is nothing once the words are higher than 4.5rem.
 */
const place =
  "flex min-w-0 flex-col self-stretch before:max-h-[clamp(0px,(4.5rem_-_100%)*999,0.75rem)] before:flex-1 after:flex-1";

/** A sentence at one end and the button at the other: a call between two sections, for which a panel is too much. */
export function CtaBar({
  look = "lines",
  title = text.title,
  description = text.description,
  action = text.action,
  secondAction = text.secondAction,
  children,
  ...props
}: CtaBarProps) {
  const row = (
    // The words want 28rem. Where they and the buttons don't fit side by side, the buttons go below them.
    <div className={cn("flex flex-wrap items-start gap-x-12 gap-y-6", frames[look])}>
      <div className="flex min-h-11 min-w-0 grow basis-md flex-col justify-center">
        <SectionTitle size="sm">{title}</SectionTitle>
        {description && (
          <SectionDescription className="not-first:mt-1.5 text-base">
            {description}
          </SectionDescription>
        )}
      </div>
      {children ? (
        <div className="min-w-0 max-w-full basis-96">{children}</div>
      ) : (
        <div className={place}>
          <SectionActions>
            <a href={action.href} className={buttonVariants({ size: "lg" })}>
              {action.icon}
              {action.label}
            </a>
            {secondAction && (
              <a
                href={secondAction.href}
                className={buttonVariants({ size: "lg", variant: "outline" })}
              >
                {secondAction.icon}
                {/* A phone number keeps its order on a page that is read from the right. */}
                <bdi>{secondAction.label}</bdi>
              </a>
            )}
          </SectionActions>
        </div>
      )}
    </div>
  );
  return (
    <Section spacing="sm" tone={look === "band" ? "muted" : "default"} {...props}>
      {look === "card" ? (
        <SectionPanel tone="outlined" size="sm">
          {row}
        </SectionPanel>
      ) : (
        row
      )}
    </Section>
  );
}
