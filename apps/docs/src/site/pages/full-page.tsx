import { buttonVariants } from "glowyx-ui";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { readBlockFiles } from "../block-files";
import { TemplateMotion } from "../block-motion";
import { bringsMain, fillsWindow, importedBy, movesWith } from "../block-pieces";
import { MotionToggle } from "../home/motion-toggle";
import { MadeUpLinks } from "../made-up-links";
import { SiteHeader } from "../site-header";
import { SiteLink } from "../site-link";

/** In a box of its own height it has no room to stay in as the page scrolls. */
const Header = ({ isFrame, children }: { isFrame: boolean; children: ReactNode }) =>
  isFrame ? <div data-site-header="">{children}</div> : children;

/** A block alone, at the visitor's width, as it would be in an app. The header leads back to its page. */
export function FullPage({ id, children }: { id: string; children: ReactNode }) {
  const files = readBlockFiles(id);
  const hasMain = bringsMain(files);
  return (
    <>
      {/* Below a header of its own, or where the section fills the window, the one here goes with the page. */}
      <Header isFrame={hasMain || fillsWindow(files)}>
        <SiteHeader
          tools={
            <>
              {movesWith(importedBy(files)) ? <MotionToggle /> : null}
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
      </Header>
      <MadeUpLinks
        as={hasMain ? "div" : "main"}
        id="content"
        tabIndex={-1}
        className="outline-none"
      >
        <TemplateMotion>{children}</TemplateMotion>
      </MadeUpLinks>
    </>
  );
}
