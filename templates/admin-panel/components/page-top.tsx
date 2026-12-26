import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "glowyx-ui";
import type { ReactNode } from "react";

/** The room at both ends of every line, so that titles, tables and forms begin at one edge. */
export const gutter = "px-4 lg:px-6";

/** The first line of a page: its title, a figure or a sentence about it, and what can be done. */
export function PageTop({
  title,
  about,
  children,
  line = true,
}: {
  title: ReactNode;
  about?: ReactNode;
  /** Small buttons, which stand at the end of the line on a phone too. */
  children?: ReactNode;
  /** Whether a line parts it from what follows. Default true. */
  line?: boolean;
}) {
  return (
    <div
      className={`${gutter} ${line ? "border-border border-b" : ""} flex flex-wrap items-center gap-x-4 gap-y-2 py-3`}
    >
      <PageHeader size="sm" className="w-auto flex-1 basis-40">
        <PageHeaderTitle headingLevel={1} className="text-xl">
          {title}
        </PageHeaderTitle>
        {about !== undefined && (
          <PageHeaderDescription className="mt-0">{about}</PageHeaderDescription>
        )}
      </PageHeader>
      {children && <div className="flex gap-2 print:hidden">{children}</div>}
    </div>
  );
}
