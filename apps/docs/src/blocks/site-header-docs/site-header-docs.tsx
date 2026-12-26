import { cn } from "cn";
import {
  Button,
  IconButton,
  Link,
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuLinkItem,
  MenuTrigger,
  MobileNav,
  MobileNavContent,
  MobileNavFooter,
  MobileNavGroup,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
  Navbar,
  NavbarBrand,
  type NavbarProps,
  TabNav,
  TabNavLink,
} from "glowyx-ui";
import { ChevronDownIcon, CodeXmlIcon, TriangleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type DocsLink,
  type DocsPart,
  type DocsVersion,
  brand as ourBrand,
  labels as ourLabels,
  links as ourLinks,
  parts as ourParts,
  source as ourSource,
  versions as ourVersions,
} from "./site-header-docs-data";
import { pageIn, partsIn, placeIn } from "./site-header-docs-places";
import { DocsSearch } from "./site-header-docs-search";

export interface SiteHeaderDocsProps extends Omit<NavbarProps, "children" | "results"> {
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  /** The address of the open page. The version, the part and the links to other versions follow from it. */
  path?: string;
  /** The newest first. With one alone there is no menu. */
  versions?: readonly DocsVersion[];
  parts?: readonly DocsPart[];
  links?: readonly DocsLink[];
  source?: DocsLink | null;
  /** The address of a page with all results. It is given the words as `?q=`. */
  results?: string | null;
  /** Lets "/" open the search too, where nobody is typing. Default false. */
  slash?: boolean;
  /** At the end of the bar, and at the foot of a phone's sheet: a button for light and dark, a language. */
  tools?: ReactNode;
  labels?: Partial<typeof ourLabels>;
}

/** The top of a documentation: the version, the search and the parts of it, and a way out of an old version. */
export function SiteHeaderDocs({
  brand = ourBrand,
  home = "/",
  path,
  versions = ourVersions,
  parts = ourParts,
  links = ourLinks,
  source = ourSource,
  results = null,
  slash = false,
  tools,
  labels: ownLabels,
  className,
  ...props
}: SiteHeaderDocsProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { version, page } = placeIn(versions, path);
  const shownParts = partsIn(parts, version, path);
  const others = versions
    .filter((each) => each !== version)
    .map((each) => ({ ...each, ...pageIn(each, page) }));
  const newest = version?.isOld ? others.find(({ isOld }) => !isOld) : undefined;

  const versionMenu = version && (
    <Menu modal={false}>
      <MenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="ms-1 min-w-0 max-w-32 shrink-0 gap-1.5 px-2.5 md:ms-0 tabular-nums pointer-coarse:min-h-10 noscript:hidden"
          />
        }
        aria-label={[labels.version(version.id), version.note].filter(Boolean).join(", ")}
      >
        {version.isOld && <OldSign />}
        <span className="truncate">{version.id}</span>
        <ChevronDownIcon aria-hidden="true" className="-me-0.5 text-muted-foreground" />
      </MenuTrigger>
      <MenuContent align="start" className="w-72 max-w-(--available-width)">
        <MenuGroup>
          <MenuGroupLabel>{labels.versions}</MenuGroupLabel>
          {versions.map((each) => {
            const { href, isThere } = pageIn(each, page);
            return (
              <MenuLinkItem
                key={each.id}
                href={href}
                aria-current={each === version ? "true" : undefined}
                className="items-start gap-3 aria-[current]:bg-muted"
              >
                <span className="min-w-8 shrink-0 font-medium tabular-nums">{each.id}</span>
                <span className="min-w-0 text-muted-foreground text-sm/5 wrap-anywhere">
                  {each.note}
                  {!isThere && <span className="block text-xs/5">{labels.lacksPage}</span>}
                </span>
              </MenuLinkItem>
            );
          })}
        </MenuGroup>
      </MenuContent>
    </Menu>
  );

  return (
    <Navbar
      variant="line"
      width="xl"
      path={path}
      {...props}
      className={cn(
        "*:data-[slot=navbar-row]:flex-wrap *:data-[slot=navbar-row]:py-0",
        // Without scripts it is three rows of links, which would cover a phone.
        "noscript:relative",
        className,
      )}
    >
      <div className="flex min-h-(--glowyx-navbar-height) w-full min-w-0 flex-wrap items-center gap-x-1 py-1 md:justify-end md:gap-x-3">
        <NavbarBrand href={home} homeLabel={labels.home}>
          {brand}
        </NavbarBrand>
        {versions.length > 1 && versionMenu}
        {version && versions.length > 1 && (
          <span className="hidden text-sm tabular-nums noscript:inline">{version.id}</span>
        )}
        <div className="ms-auto flex min-w-0 justify-center md:me-auto md:max-w-100 md:grow md:basis-48">
          {version?.index && (
            <DocsSearch index={version.index} results={results} slash={slash} labels={ownLabels} />
          )}
        </div>
        {links.length > 0 && (
          <nav aria-label={labels.links} className="max-lg:hidden">
            <ul className="m-0 flex list-none items-center p-0">
              {links.map(({ label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    className="flex min-h-9 items-center whitespace-nowrap rounded-md px-3 text-muted-foreground text-sm hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {(tools || source) && (
          <div className="flex shrink-0 items-center gap-1 max-lg:hidden">
            {tools}
            {source && (
              <IconButton label={source.label} render={<a href={source.href} />}>
                <CodeXmlIcon />
              </IconButton>
            )}
          </div>
        )}
        <MobileNav path={path}>
          <MobileNavTrigger label={labels.menu} hideFrom="lg" className="-me-2.5 noscript:hidden" />
          <MobileNavContent title={brand || labels.menu} closeLabel={labels.close}>
            <MobileNavList label={labels.parts}>
              {shownParts.map(({ label, href, isCurrent }) => (
                <MobileNavLink key={label} href={href} current={isCurrent}>
                  {label}
                </MobileNavLink>
              ))}
              {version && others.length > 0 && (
                <MobileNavGroup label={labels.version(version.id)}>
                  {others.map(({ id, href, note }) => (
                    <MobileNavLink key={id} href={href} current={false}>
                      <span className="min-w-0 wrap-anywhere">
                        <span className="tabular-nums">{id}</span>
                        {note && (
                          <span className="block text-muted-foreground text-sm/5">{note}</span>
                        )}
                      </span>
                    </MobileNavLink>
                  ))}
                </MobileNavGroup>
              )}
            </MobileNavList>
            {(links.length > 0 || source) && (
              <MobileNavList label={labels.links} className="border-border border-t">
                {[...links, ...(source ? [source] : [])].map(({ label, href }) => (
                  <MobileNavLink key={label} href={href}>
                    {label}
                  </MobileNavLink>
                ))}
              </MobileNavList>
            )}
            {tools && <MobileNavFooter>{tools}</MobileNavFooter>}
          </MobileNavContent>
        </MobileNav>
      </div>
      {(shownParts.length > 0 || newest) && (
        <div
          className={cn(
            "flex w-full min-w-0 flex-wrap items-center gap-x-6",
            // On a phone the sheet has the parts, and the page keeps the room.
            !newest && "max-md:hidden noscript:flex",
          )}
        >
          {shownParts.length > 0 && (
            <TabNav
              label={labels.parts}
              size="sm"
              className="-ms-2.5 grow basis-80 border-b-0 max-md:hidden noscript:block"
            >
              {shownParts.map(({ label, href, isCurrent }) => (
                <TabNavLink key={label} href={href} current={isCurrent}>
                  {label}
                </TabNavLink>
              ))}
            </TabNav>
          )}
          {newest && (
            <p className="flex min-w-0 items-center gap-2 py-1.5 text-sm/5">
              <OldSign />
              <span className="min-w-0 wrap-anywhere">
                {version?.note && `${version.note}. `}
                <Link href={newest.href} className="font-medium">
                  {newest.isThere ? labels.samePage(newest.id) : labels.goTo(newest.id)}
                </Link>
              </span>
            </p>
          )}
        </div>
      )}
      {/* Neither the menu nor the sheet opens without scripts. */}
      <ul className="m-0 hidden w-full list-none flex-wrap gap-x-5 p-0 pb-2 text-sm noscript:flex">
        {[
          ...others.map(({ id, href }) => ({ label: labels.version(id), href })),
          ...links,
          ...(source ? [source] : []),
        ].map(({ label, href }) => (
          <li key={label}>
            <Link href={href}>{label}</Link>
          </li>
        ))}
      </ul>
    </Navbar>
  );
}

/** The words beside it say what it means. */
const OldSign = () => (
  <span
    aria-hidden="true"
    className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-warning text-warning-foreground [&_svg]:size-3"
  >
    <TriangleAlertIcon />
  </span>
);
