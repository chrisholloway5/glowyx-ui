import { cn } from "cn";
import {
  buttonVariants,
  Link,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionPanel,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { type CallLink, text } from "./cta-centered-data";

export interface CtaCenteredProps extends Omit<SectionProps, "title" | "children"> {
  /** The panel's ground. `open` has no panel, only space and a hairline above. */
  look?: "primary" | "muted" | "inverse" | "open";
  title?: ReactNode;
  description?: ReactNode;
  action?: CallLink;
  /** The quieter way, or `null` for none. */
  secondAction?: CallLink | null;
  /** A small line below the button. */
  note?: ReactNode;
  /** Stands in the buttons' place, such as a form with one field. */
  children?: ReactNode;
}

/**
 * The filled panels are brightest behind the title. `primary` gets there by its other parts: they go away from
 * the lightness of the text, to dark under white words and to light under dark ones, so the words only gain
 * contrast, in every theme. A light on top of the brand's colour would take it from them.
 */
const shade =
  "before:absolute before:inset-0 before:-z-10 forced-colors:before:hidden print:before:hidden";
const shades = {
  primary: cn(
    shade,
    "[--cta-shade:oklch(from_var(--primary-foreground)_calc(1-l)_0_0)] before:bg-[radial-gradient(75%_120%_at_50%_0%,transparent_25%,color-mix(in_oklab,var(--cta-shade)_30%,transparent))]",
  ),
  inverse: cn(
    shade,
    "before:bg-[radial-gradient(60%_90%_at_50%_-15%,color-mix(in_oklab,var(--primary)_24%,transparent),transparent)]",
  ),
  muted: "",
};

/** The end of a page: one sentence, one button. */
export function CtaCentered({
  look = "primary",
  title = text.title,
  description = text.description,
  action = text.action,
  secondAction = text.secondAction,
  note = text.note,
  children,
  ...props
}: CtaCenteredProps) {
  const open = look === "open";
  const words = (
    <SectionHeader
      align="center"
      // On a phone the panel is the screen's width, and centred lines under a wide button look torn.
      className={cn(!open && "@max-2xl/section:items-start @max-2xl/section:text-start")}
    >
      <SectionTitle size="lg">{title}</SectionTitle>
      {description && <SectionDescription>{description}</SectionDescription>}
      {children ? (
        <div className="mt-7 w-full max-w-md">{children}</div>
      ) : (
        <SectionActions className={cn("gap-x-6", !open && "@max-2xl/section:justify-start!")}>
          <a
            href={action.href}
            className={cn(buttonVariants({ size: "lg" }), "@max-md/section:w-full")}
          >
            {action.label}
          </a>
          {secondAction && (
            <Link
              href={secondAction.href}
              standalone
              variant="quiet"
              tone="default"
              icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
              className="font-medium"
            >
              {secondAction.label}
            </Link>
          )}
        </SectionActions>
      )}
      {note && <p className="mt-5 text-muted-foreground text-sm">{note}</p>}
    </SectionHeader>
  );

  return (
    <Section spacing={open ? "lg" : "md"} {...props}>
      {open ? (
        <>
          <hr className="mx-auto mb-(--glowyx-section-space,6rem) w-full border-border" />
          {words}
        </>
      ) : (
        <SectionPanel tone={look} size="lg" bleed className={shades[look]}>
          {words}
        </SectionPanel>
      )}
    </Section>
  );
}
