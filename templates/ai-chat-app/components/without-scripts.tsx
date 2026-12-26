import { Link } from "glowyx-ui";
import { pages } from "@/content/site";

/**
 * For browsers that run no scripts: what the page needs one for, and what can be read all the same. What it stands in
 * for is put away by `noscript:hidden`.
 */
export function WithoutScripts({ children }: { children: string }) {
  return (
    <p className="hidden max-w-prose text-pretty noscript:block">
      {children} Without scripts only{" "}
      <Link href={pages.privacy.href}>what is said about privacy</Link> can be read.
    </p>
  );
}
