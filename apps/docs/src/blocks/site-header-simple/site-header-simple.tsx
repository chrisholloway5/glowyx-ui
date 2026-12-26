import { cn } from "cn";
import {
  buttonVariants,
  MobileNav,
  MobileNavContent,
  MobileNavFooter,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarLink,
  type NavbarProps,
  Skeleton,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type HeaderLink,
  brand as ourBrand,
  labels as ourLabels,
  links as ourLinks,
  signIn as ourSignIn,
  start as ourStart,
} from "./site-header-simple-data";

export interface SiteHeaderSimpleProps extends Omit<NavbarProps, "children"> {
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  links?: readonly HeaderLink[];
  /** Where the links stand: after the logo, in the middle, or beside the buttons. */
  align?: "start" | "center" | "end";
  /** Stands before the buttons at every width: a button for the search, a switch for dark mode. */
  tools?: ReactNode;
  /** The quiet way in, or `null` for none. */
  signIn?: HeaderLink | null;
  start?: HeaderLink | null;
  /** For somebody who is signed in, such as a `UserMenu`. It takes the place of the two buttons. */
  account?: ReactNode;
  /** While nobody knows yet whether they are signed in: keeps the place of the buttons, and offers neither. */
  pending?: boolean;
  labels?: Partial<typeof ourLabels>;
}

/**
 * The widths of the bar from which all links stand in it. Below, a sheet has them. Each is written out,
 * as Tailwind reads the names of its classes from the file.
 */
const steps = [
  { from: 36, links: "@max-[36rem]/bar:hidden", menu: "@[36rem]/bar:hidden" },
  { from: 42, links: "@max-[42rem]/bar:hidden", menu: "@[42rem]/bar:hidden" },
  { from: 48, links: "@max-[48rem]/bar:hidden", menu: "@[48rem]/bar:hidden" },
  { from: 54, links: "@max-[54rem]/bar:hidden", menu: "@[54rem]/bar:hidden" },
  { from: 60, links: "@max-[60rem]/bar:hidden", menu: "@[60rem]/bar:hidden" },
  { from: 70, links: "@max-[70rem]/bar:hidden", menu: "@[70rem]/bar:hidden" },
  { from: 80, links: "@max-[80rem]/bar:hidden", menu: "@[80rem]/bar:hidden" },
] as const;

/** The same for the button beside the logo on a phone. In the sheet it is always. */
const buttonSteps = [
  { from: 22, button: "@max-[22rem]/bar:hidden" },
  { from: 26, button: "@max-[26rem]/bar:hidden" },
  { from: 32, button: "@max-[32rem]/bar:hidden" },
] as const;

/** About how wide a word is in the bar, in rem. A letter of Chinese, Japanese or Korean is as wide as two. */
const widthOf = ({ label }: HeaderLink) =>
  label.replace(/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/g, "xx").length * 0.43;

/**
 * Whether all links fit goes by their words, not by the kind of device. It is worked out here and not
 * measured in the browser, so a server writes the same bar, and nothing in it changes when the script comes.
 */
function roomFor({
  links,
  align,
  actions,
  hasTools,
}: {
  links: readonly HeaderLink[];
  align: "start" | "center" | "end";
  actions: readonly HeaderLink[];
  hasTools: boolean;
}) {
  // The logo, the page's two edges, and what a link and a button have around their words.
  const logo = 8;
  const edges = 4;
  const middle = links.reduce((sum, link) => sum + widthOf(link) + 1.75, 0);
  const end = actions.reduce((sum, link) => sum + widthOf(link) + 2.5, hasTools ? 3 : 0);
  // Links in the middle need as much on one side as on the other.
  const need = edges + middle + 2.5 + (align === "center" ? 2 * Math.max(logo, end) : logo + end);
  return steps.find(({ from }) => from >= need) ?? steps[steps.length - 1];
}

/** The bar on top of a website: a logo, a handful of links, two buttons. On a phone a sheet has the links. */
export function SiteHeaderSimple({
  brand = ourBrand,
  home = "/",
  links = ourLinks,
  align = "start",
  tools,
  signIn = ourSignIn,
  start = ourStart,
  account,
  pending = false,
  labels: ownLabels,
  path,
  className,
  ...props
}: SiteHeaderSimpleProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isOut = !account && !pending;
  const hasLinks = links.length > 0;
  const actions = isOut ? [signIn, start].filter((action) => action !== null) : [];
  const step = roomFor({ links, align, actions, hasTools: Boolean(tools) });
  // Beside the logo, the button of the sheet and the page's two edges.
  const buttonRoom = start && widthOf(start) + (tools ? 19 : 16);
  const buttonStep =
    buttonSteps.find(({ from }) => from >= (buttonRoom ?? 0)) ??
    buttonSteps[buttonSteps.length - 1];

  return (
    <Navbar
      height="lg"
      path={path}
      {...props}
      className={cn(
        "[container:bar/inline-size]",
        // Without scripts no sheet opens, so the links stand below the logo.
        "noscript:*:data-[slot=navbar-row]:flex-wrap",
        className,
      )}
    >
      <NavbarBrand href={home} homeLabel={labels.home}>
        {brand}
      </NavbarBrand>
      {hasLinks && (
        <NavbarContent
          align={align}
          label={labels.main}
          className={cn(
            step?.links,
            "noscript:@max-[48rem]/bar:order-last noscript:@max-[48rem]/bar:-ms-3 noscript:flex noscript:@max-[48rem]/bar:basis-full",
          )}
        >
          {links.map(({ label, href }) => (
            <NavbarLink key={label} href={href}>
              {label}
            </NavbarLink>
          ))}
        </NavbarContent>
      )}
      {(hasLinks || actions.length > 0 || tools || account || pending) && (
        <NavbarActions>
          {tools}
          {pending && !account && <Skeleton className="h-9 w-24" />}
          {account}
          {isOut && signIn && (
            <a
              href={signIn.href}
              className={cn(buttonVariants({ variant: "ghost" }), hasLinks && step?.links)}
            >
              {signIn.label}
            </a>
          )}
          {isOut && start && (
            <a href={start.href} className={cn(buttonVariants(), hasLinks && buttonStep?.button)}>
              {start.label}
            </a>
          )}
          {hasLinks && (
            <MobileNav path={path}>
              <MobileNavTrigger
                label={labels.menu}
                className={cn("-me-2.5 noscript:hidden", step?.menu)}
              />
              <MobileNavContent title={brand} closeLabel={labels.close}>
                <MobileNavList label={labels.main}>
                  {links.map(({ label, href }) => (
                    <MobileNavLink key={label} href={href}>
                      {label}
                    </MobileNavLink>
                  ))}
                </MobileNavList>
                {actions.length > 0 && (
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
          )}
        </NavbarActions>
      )}
    </Navbar>
  );
}
