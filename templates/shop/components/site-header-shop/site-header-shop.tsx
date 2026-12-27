import {
  Container,
  MobileNav,
  MobileNavContent,
  MobileNavGroup,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
  NavbarBrand,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  NavigationMenuTrigger,
  ShopPicture,
} from "glowyx-ui";
import { HeartIcon, UserRoundIcon } from "lucide-react";
import type { ReactNode } from "react";
import { HeaderCart } from "./site-header-shop-cart";
import {
  type Department,
  account as ourAccount,
  brand as ourBrand,
  departments as ourDepartments,
  labels as ourLabels,
  sale as ourSale,
  saved as ourSaved,
  type ShopLink,
  type Suggest,
} from "./site-header-shop-data";
import { HeaderFrame, type HeaderFrameProps } from "./site-header-shop-frame";
import { ShopSearch } from "./site-header-shop-search";

export interface SiteHeaderShopProps
  extends Omit<HeaderFrameProps, "first" | "second" | "phoneOnly"> {
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  /** The address of the open page, such as "/c/lamps". It marks the department people are in. */
  path?: string;
  departments?: readonly Department[];
  sale?: ShopLink | null;
  account?: ShopLink | null;
  saved?: ShopLink | null;
  /** The page with the results of a search. It gets the words as `?q=`. */
  searchAction?: string;
  /** What comes up while people type. Give it from a client component. */
  suggest?: Suggest;
  /** How many things are in the cart. Leave it out until you know: 0 says that it is empty. */
  cartCount?: number;
  /** Where the cart is, without `onOpenCart`. */
  cartHref?: string;
  /** Opens your cart beside the page. Give it from a client component. */
  onOpenCart?: () => void;
  /** Whether a new count is read out. Turn it off if the page says it by itself, as a toast does. */
  announceCart?: boolean;
  /** A button of your own for the cart, such as the one of a drawer. */
  cart?: ReactNode;
  labels?: Partial<typeof ourLabels>;
}

/** The top of a shop: a search with room, the way to the cart, and the departments in a row beneath. */
export function SiteHeaderShop({
  brand = ourBrand,
  home = "/",
  path,
  departments = ourDepartments,
  sale = ourSale,
  account = ourAccount,
  saved = ourSaved,
  searchAction = "/search",
  suggest,
  cartCount,
  cartHref = "/cart",
  onOpenCart,
  announceCart = true,
  cart,
  // What the parts in the browser get. They have the words by themselves, as functions can't be sent.
  labels: ownLabels,
  ...props
}: SiteHeaderShopProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const search = { action: searchAction, suggest, labels: ownLabels };
  const own = [
    { link: account, icon: <UserRoundIcon /> },
    { link: saved, icon: <HeartIcon /> },
  ].flatMap(({ link, icon }) => (link ? [{ ...link, icon }] : []));

  const hasRow = departments.length > 0 || sale !== null;
  const everything = [...departments, ...(sale ? [sale] : []), ...own];

  const sheet = (
    <MobileNav path={path}>
      <MobileNavTrigger label={labels.menu} hideFrom="md" className="-ms-2.5 noscript:hidden" />
      <MobileNavContent title={brand} closeLabel={labels.close}>
        <MobileNavList label={labels.departments}>
          {departments.map(({ label, href, sorts, all, picture }) =>
            sorts.length === 0 ? (
              <MobileNavLink key={label} href={href} icon={<Thumb picture={picture} />}>
                {label}
              </MobileNavLink>
            ) : (
              <MobileNavGroup key={label} label={label} icon={<Thumb picture={picture} />}>
                {[...sorts, { label: all, href }].map((sort) => (
                  <MobileNavLink key={sort.label} href={sort.href} match="exact">
                    {sort.label}
                  </MobileNavLink>
                ))}
              </MobileNavGroup>
            ),
          )}
          {sale && (
            <MobileNavLink href={sale.href} className="font-semibold text-primary">
              {sale.label}
            </MobileNavLink>
          )}
        </MobileNavList>
        {own.length > 0 && (
          <MobileNavList label={labels.yours} className="border-border border-t">
            {own.map(({ label, href, icon }) => (
              <MobileNavLink key={label} href={href} icon={icon}>
                {label}
              </MobileNavLink>
            ))}
          </MobileNavList>
        )}
      </MobileNavContent>
    </MobileNav>
  );

  return (
    <HeaderFrame
      {...props}
      phoneOnly={!hasRow}
      first={
        <Container
          size="xl"
          className="flex min-h-14 items-center gap-1 py-1.5 md:min-h-18 md:gap-[min(--spacing(6),4vw)]"
        >
          {everything.length > 0 && sheet}
          <div className="flex min-w-8">
            <NavbarBrand href={home} homeLabel={labels.home}>
              {brand}
            </NavbarBrand>
          </div>
          <ShopSearch {...search} className="mx-auto max-w-2xl grow basis-96 max-md:hidden" />
          <div className="-me-2 ms-auto flex shrink-0 items-start">
            {own.map(({ label, href, icon }) => (
              <a
                key={label}
                href={href}
                className="flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-md px-2 py-1.5 font-medium text-foreground text-xs/4 no-underline hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring max-md:hidden [&_svg]:size-5"
              >
                {icon}
                <span className="max-lg:sr-only">{label}</span>
              </a>
            ))}
            {cart ?? (
              <HeaderCart
                count={cartCount}
                href={cartHref}
                onOpen={onOpenCart}
                announced={announceCart}
                labels={ownLabels}
              />
            )}
          </div>
        </Container>
      }
      second={
        <Container size="xl">
          <ShopSearch {...search} className="py-1.5 md:hidden" />
          {hasRow && (
            <div className="flex min-h-11 items-center gap-1 max-md:hidden noscript:hidden">
              {departments.length > 0 && (
                <NavigationMenu
                  label={labels.departments}
                  moreLabel={labels.more}
                  path={path}
                  className="-ms-3 grow"
                >
                  <NavigationMenuList>
                    {departments.map(({ label, href, sorts, all }) => (
                      <NavigationMenuItem key={label}>
                        {sorts.length === 0 ? (
                          <NavigationMenuLink href={href}>{label}</NavigationMenuLink>
                        ) : (
                          <>
                            <NavigationMenuTrigger>{label}</NavigationMenuTrigger>
                            <NavigationMenuContent className="w-64">
                              {[...sorts, { label: all, href }].map((sort) => (
                                <NavigationMenuPanelLink
                                  key={sort.label}
                                  href={sort.href}
                                  title={sort.label}
                                  match="exact"
                                />
                              ))}
                            </NavigationMenuContent>
                          </>
                        )}
                      </NavigationMenuItem>
                    ))}
                  </NavigationMenuList>
                </NavigationMenu>
              )}
              {sale && <SaleLink {...sale} />}
            </div>
          )}
          {/* Neither a panel nor the sheet opens without scripts. */}
          {everything.length > 0 && (
            <ul className="m-0 hidden list-none flex-wrap gap-x-5 p-0 py-1 text-sm noscript:flex">
              {everything.map(({ label, href }) => (
                <li key={label}>
                  <a href={href} className="inline-flex min-h-8 items-center text-foreground">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Container>
      }
    />
  );
}

const SaleLink = ({ label, href }: ShopLink) => (
  <a
    href={href}
    className="-me-3 inline-flex min-h-9 shrink-0 items-center first:-ms-3 first:me-0 rounded-md px-3 font-semibold text-primary text-sm no-underline hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
  >
    {label}
  </a>
);

const Thumb = ({ picture }: Pick<Department, "picture">) => (
  <span className="block size-10 shrink-0 overflow-hidden rounded-md bg-muted">
    {picture && <ShopPicture picture={picture} alt="" className="aspect-auto size-full p-1" />}
  </span>
);
