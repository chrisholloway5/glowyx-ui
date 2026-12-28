import { mainLinks } from "./main-links";
import { SiteHeaderView, type SiteHeaderViewProps } from "./site-header-view";

/**
 * The header of every page. Each page draws it, or its layout does, so that a page can hand it a
 * control of its own. It stays at the top but in a window so low or so narrow that it would cover a
 * third of it.
 */
export function SiteHeader({ tools }: Pick<SiteHeaderViewProps, "tools">) {
  return <SiteHeaderView links={mainLinks} tools={tools} />;
}
