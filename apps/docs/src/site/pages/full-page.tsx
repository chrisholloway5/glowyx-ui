import { buttonVariants } from "glowyx-ui";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { readBlockFiles } from "../block-files";
import { TemplateMotion } from "../block-motion";
import { importedBy, movesWith } from "../block-pieces";
import { MotionToggle } from "../home/motion-toggle";
import { MadeUpLinks } from "../made-up-links";
import { SiteHeader } from "../site-header";
import { SiteLink } from "../site-link";

/** A block alone, at the visitor's width, as it would be in an app. The header leads back to its page. */
export function FullPage({ id, children }: { id: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader
        tools={
          <>
            {movesWith(importedBy(readBlockFiles(id))) ? <MotionToggle /> : null}
            <SiteLink
              href={`/docs/blocks/${id}/`}
              className={buttonVariants({
                variant: "ghost",
                className: "max-md:w-10 max-md:px-0",
              })}
            >
              <ArrowLeft aria-hidden="true" className="rtl:rotate-180" />
              <span className="max-md:sr-only">Docs page</span>
            </SiteLink>
          </>
        }
      />
      <MadeUpLinks as="main" id="content" tabIndex={-1} className="outline-none">
        <TemplateMotion>{children}</TemplateMotion>
      </MadeUpLinks>
    </>
  );
}
