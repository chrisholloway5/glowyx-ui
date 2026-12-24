import type { ReactNode } from "react";
import type { DocsSection } from "../site/docs-page";

/** The words of a guide. Its title is in content/guides.ts. */
export interface Guide {
  lead: ReactNode;
  sections: readonly DocsSection[];
  /** After the last section. */
  foot?: ReactNode;
}
