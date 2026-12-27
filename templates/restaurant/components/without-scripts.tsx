import { Link } from "glowyx-ui";
import { place, site } from "@/content/site";
import { withoutScripts as words } from "@/content/words";

/**
 * Stands where a page asks and counts, for browsers that run no scripts: how else to reach the house. What it
 * stands in for is put away by `noscript:hidden`.
 */
export function WithoutScripts() {
  return (
    <p className="mx-auto hidden max-w-md text-balance px-4 pb-24 text-center text-lg noscript:block">
      {words.before}{" "}
      <Link href={`tel:${place.phone.replaceAll(" ", "")}`} className="whitespace-nowrap">
        {place.phone}
      </Link>{" "}
      {words.or} <Link href={`mailto:${site.email}`}>{site.email}</Link>.
    </p>
  );
}
