import { PageHeader, PageHeaderActions, PageHeaderDescription, PageHeaderTitle } from "glowyx-ui";
import type { ReactNode } from "react";

/** The room at both ends of every line, so that titles, tables and forms begin at one edge. */
export const gutter = "px-4 lg:px-6";

/** The first line of a page: its title, a figure or a sentence about it, and what can be done. */
export function PageTop({
  title,
  about,
  children,
}: {
  title: ReactNode;
  about?: ReactNode;
  /** `PageHeaderAction`s. */
  children?: ReactNode;
}) {
  return (
    <PageHeader size="sm" className={`${gutter} min-h-15 content-center py-3`}>
      <PageHeaderTitle headingLevel={1} className="text-xl">
        {title}
      </PageHeaderTitle>
      {about !== undefined && <PageHeaderDescription>{about}</PageHeaderDescription>}
      {children && <PageHeaderActions>{children}</PageHeaderActions>}
    </PageHeader>
  );
}
