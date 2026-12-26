import { cn } from "cn";
import type { ReactNode } from "react";

/** A card on the table: two hairlines, one inside the other. */
export function SupperCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className="border border-foreground/20 p-1.5 print:border-0 print:p-0">
      <div
        className={cn(
          "border border-foreground/20 bg-card px-5 py-12 text-card-foreground sm:px-12 md:px-16 md:py-16 print:border-0 print:bg-transparent print:p-0",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
