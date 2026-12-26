import { cn } from "cn";
import {
  buttonVariants,
  Link,
  MobileNav,
  MobileNavContent,
  MobileNavFooter,
  MobileNavGroup,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  type NavbarProps,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  NavigationMenuTrigger,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type HeaderGroup,
  type HeaderLink,
  brand as ourBrand,
  entries as ourEntries,
  labels as ourLabels,
  signIn as ourSignIn,
  start as ourStart,
} from "./site-header-menus-data";

export interface SiteHeaderMenusProps extends Omit<NavbarProps, "children"> {
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  /** Links, and words that open a panel of pages. Four stand beside a logo on a tablet. */
  entries?: readonly (HeaderLink | HeaderGroup)[];
  /** The quiet way in, or `null` for none. */
  signIn?: HeaderLink | null;
  start?: HeaderLink | null;
  labels?: Partial<typeof ourLabels>;
}

/** The bar on top of a website, with two words that open a panel of pages. On a phone a sheet has them all. */
export function SiteHeaderMenus({
  brand = ourBrand,
  home = "/",
  entries = ourEntries,
  signIn = ourSignIn,
  start = ourStart,
  labels: ownLabels,
  path,
  className,
  ...props
}: SiteHeaderMenusProps) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <Navbar
      height="lg"
      {...props}
      // Without scripts neither the sheet nor a panel opens. So the plain links stand below the logo on a phone,
      // and the pages of the panels have to be in the footer.
      className={cn("noscript:max-md:*:data-[slot=navbar-row]:flex-wrap", className)}
    >
      <NavbarBrand href={home} homeLabel={labels.home}>
        {brand}
      </NavbarBrand>
      <NavbarContent
        align="center"
        showFrom="md"
        className="noscript:max-md:order-last noscript:max-md:-ms-3 noscript:max-md:flex noscript:max-md:basis-full"
      >
        <NavigationMenu label={labels.main} moreLabel={labels.more} path={path} align="center">
          <NavigationMenuList>
            {entries.map((entry) => (
              <NavigationMenuItem
                key={entry.label}
                className={cn("pages" in entry && "noscript:hidden")}
              >
                {"pages" in entry ? (
                  <>
                    <NavigationMenuTrigger>{entry.label}</NavigationMenuTrigger>
                    <NavigationMenuContent columns={entry.columns}>
                      {entry.pages.map(({ label, ...page }) => (
                        <NavigationMenuPanelLink key={page.href} title={label} {...page} />
                      ))}
                      {entry.all && (
                        <div className="border-border border-t bg-muted/50 px-4.5 py-2.5 text-sm">
                          <Link
                            href={entry.all.href}
                            standalone
                            variant="quiet"
                            icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
                          >
                            {entry.all.label}
                          </Link>
                        </div>
                      )}
                    </NavigationMenuContent>
                  </>
                ) : (
                  <NavigationMenuLink href={entry.href}>{entry.label}</NavigationMenuLink>
                )}
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
      </NavbarContent>
      <NavbarActions>
        {signIn && (
          <a
            href={signIn.href}
            className={cn(buttonVariants({ variant: "ghost" }), "max-md:hidden")}
          >
            {signIn.label}
          </a>
        )}
        {start && (
          <a href={start.href} className={cn(buttonVariants(), "max-sm:hidden")}>
            {start.label}
          </a>
        )}
        <MobileNav path={path}>
          <MobileNavTrigger label={labels.menu} hideFrom="md" className="-me-2.5 noscript:hidden" />
          <MobileNavContent title={brand} closeLabel={labels.close}>
            <MobileNavList label={labels.main}>
              {entries.map((entry) =>
                "pages" in entry ? (
                  <MobileNavGroup key={entry.label} label={entry.label}>
                    {entry.pages.map(({ label, href, icon }) => (
                      <MobileNavLink key={href} href={href} icon={icon}>
                        {label}
                      </MobileNavLink>
                    ))}
                    {entry.all && (
                      <MobileNavLink
                        href={entry.all.href}
                        icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
                      >
                        {entry.all.label}
                      </MobileNavLink>
                    )}
                  </MobileNavGroup>
                ) : (
                  <MobileNavLink key={entry.label} href={entry.href}>
                    {entry.label}
                  </MobileNavLink>
                ),
              )}
            </MobileNavList>
            {(signIn || start) && (
              <MobileNavFooter>
                {signIn && (
                  <a
                    href={signIn.href}
                    className={buttonVariants({ variant: "outline", size: "lg" })}
                  >
                    {signIn.label}
                  </a>
                )}
                {start && (
                  <a href={start.href} className={buttonVariants({ size: "lg" })}>
                    {start.label}
                  </a>
                )}
              </MobileNavFooter>
            )}
          </MobileNavContent>
        </MobileNav>
      </NavbarActions>
    </Navbar>
  );
}
