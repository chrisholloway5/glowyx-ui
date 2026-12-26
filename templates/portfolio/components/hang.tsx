import { cn } from "cn";
import { Section, type SectionProps } from "glowyx-ui";
import type { ReactNode } from "react";

/** The line from which everything on this site hangs: the margin before it, and the room beside it. */
export const hang =
  "grid grid-cols-1 gap-y-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-12 xl:gap-x-16";

export interface HangProps extends Omit<SectionProps, "title"> {
  /** What stands in the margin, or above on a phone: a title, a number, a date. */
  margin?: ReactNode;
  children?: ReactNode;
}

/** A part of a page: small facts in the margin, and beside them what they belong to. */
export function Hang({ margin, children, className, ...props }: HangProps) {
  return (
    <Section width="xl" className={className} {...props}>
      <div className={hang}>
        <div className={cn("min-w-0", !margin && "max-lg:hidden")}>{margin}</div>
        <div className="min-w-0">{children}</div>
      </div>
    </Section>
  );
}
