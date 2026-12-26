import { cn } from "cn";
import type { ReactNode } from "react";

export interface LeaderLineProps {
  name: ReactNode;
  /** What stands at the end of the dots, such as a price. */
  end: ReactNode;
  className?: string;
}

/** A name, dots, and what it comes to, as a supper card has it. A long name breaks, and the dots go on after it. */
export function LeaderLine({ name, end, className }: LeaderLineProps) {
  return (
    <span className={cn("flex items-baseline gap-2", className)}>
      <span className="min-w-0">{name}</span>
      <span
        aria-hidden="true"
        className="min-w-6 flex-1 -translate-y-1 border-muted-foreground/50 border-b-2 border-dotted"
      />
      <span className="shrink-0 tabular-nums lining-nums">{end}</span>
    </span>
  );
}
