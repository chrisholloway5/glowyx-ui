import { cn } from "cn";
import { Link, SiteFooter, SiteFooterBar, SiteFooterLink } from "glowyx-ui";
import { hang } from "@/components/hang";
import { isSample, menu, pages, site } from "@/content/site";
import { words } from "@/content/words";

/** The last rows of every page: where to write, and the pages once more. */
export function SiteEnd() {
  return (
    <SiteFooter width="xl" variant="line">
      <div className={cn(hang, "pt-12 pb-4")}>
        <p className="note">
          {site.trade}
          <br />
          {site.place}
        </p>
        <div>
          <Link
            href={`mailto:${site.email}`}
            tone="default"
            className="display wrap-anywhere text-[clamp(1.125rem,5.6vw,1.875rem)] decoration-2 decoration-primary underline-offset-8"
          >
            {site.email}
          </Link>
          <p className="mt-4 text-muted-foreground">{site.free}.</p>
          {isSample && <p className="note mt-4">{words.sample}</p>}
        </div>
      </div>
      <SiteFooterBar>
        <p>© 2026 {site.name}</p>
        {[...menu, pages.privacy].map(({ title, href }) => (
          <SiteFooterLink key={href} href={href}>
            {title}
          </SiteFooterLink>
        ))}
      </SiteFooterBar>
    </SiteFooter>
  );
}
