import type { ReactNode } from "react";
import { gutter } from "./page-top";

/** A part of a page with its heading. Lines part it from the others, and nothing stands in a box. */
export function Part({
  id,
  title,
  action,
  children,
  className = "",
}: {
  /** Names it for screen readers and for a link to it. */
  id: string;
  title: ReactNode;
  /** What stands at the end of its heading. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={`border-border not-last:border-b py-4 ${className}`}>
      <div className={`${gutter} mb-2 flex min-h-8 flex-wrap items-center gap-x-4 gap-y-2`}>
        <h2 id={id} className="flex-1 font-medium text-muted-foreground text-sm">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Two columns with one line between them, from the top of the page to its end. */
export function Columns({ children, beside }: { children: ReactNode; beside: ReactNode }) {
  return (
    <div className="grid flex-1 content-start xl:grid-cols-[minmax(0,1fr)_22rem] xl:content-stretch">
      <div className="min-w-0 border-border max-xl:border-b xl:border-e">{children}</div>
      <div className="min-w-0">{beside}</div>
    </div>
  );
}

/** A link at the end of a heading: "All 23". */
export const More = ({ href, children }: { href: string; children: ReactNode }) => (
  <a
    href={href}
    className="rounded-sm text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
  >
    {children}
  </a>
);
