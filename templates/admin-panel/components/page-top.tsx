import { PageHeader, PageHeaderActions, PageHeaderDescription, PageHeaderTitle } from "glowyx-ui";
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
  /** `PageHeaderAction`s. */
  children?: ReactNode;
  /** Whether a line parts it from what follows. Default true. */
  line?: boolean;
}) {
  return (
    <PageHeader
      size="sm"
      className={`${gutter} ${line ? "border-border border-b" : ""} content-center py-3`}
    >
      <PageHeaderTitle headingLevel={1} className="text-xl">
        {title}
      </PageHeaderTitle>
      {about !== undefined && (
        <PageHeaderDescription className="mt-0">{about}</PageHeaderDescription>
      )}
      {children && <PageHeaderActions>{children}</PageHeaderActions>}
    </PageHeader>
  );
}
