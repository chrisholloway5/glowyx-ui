import { cn } from "cn";
import type { ReactNode } from "react";

/** A word on a wall, in its own colour, only deeper. For one or two words: it is as large as the wall allows. */
export function PaintedName({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "block font-sign text-(--wall-paint) text-[clamp(3.5rem,15cqw,11rem)] leading-none",
        className,
      )}
    >
      {children}
    </span>
  );
}
