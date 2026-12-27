import { Link, SiteFooter } from "glowyx-ui";
import { newsFeed } from "@/content/product";
import { isSample, site } from "@/content/site";
import { words } from "@/content/words";

/** The last line of every page. */
export function SiteEnd() {
  return (
    <SiteFooter
      width="full"
      variant="line"
      className="pb-6 not-has-data-[slot=site-footer-main]:pt-6 print:hidden"
    >
      <div className="flex flex-wrap gap-x-8 gap-y-2 *:min-w-0 text-muted-foreground text-sm">
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
        <p>
          {words.mistake}{" "}
          <Link href={`mailto:${site.email}`} tone="default">
            {site.email}
          </Link>
        </p>
        <p>
          <Link href={newsFeed} tone="default">
            {words.feed}
          </Link>
        </p>
        {isSample && <p className="lg:ms-auto">{words.sample(site.name)}</p>}
      </div>
    </SiteFooter>
  );
}
