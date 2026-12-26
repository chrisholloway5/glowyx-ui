import { cn } from "cn";
import { Link, SiteFooter, SiteFooterBar, SiteFooterLink } from "glowyx-ui";
import { hang } from "@/components/hang";
import { menu, pages, site } from "@/content/site";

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
            className="display wrap-anywhere text-2xl decoration-2 decoration-primary underline-offset-8 sm:text-3xl"
          >
            {site.email}
          </Link>
          <p className="mt-4 text-muted-foreground">{site.free}.</p>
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
