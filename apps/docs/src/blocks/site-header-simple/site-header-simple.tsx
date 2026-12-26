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
  /** How wide the logo is, in rem. The links have the room that it leaves. Default 8, which is 128 px. */
  logoWidth?: number;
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

/** More links than any bar has room for stay in the sheet at every width. */
const never = { links: "hidden", menu: "" };

/** How wide the row gets for each `width` of Navbar, in rem. It counts as well, not only the window. */
const widest = { prose: 34, sm: 40, md: 56, lg: 72, xl: 90, full: 90 } as const;

/** The same for the button beside the logo on a phone. In the sheet it is always. */
const buttonSteps = [
  { from: 22, button: "@max-[22rem]/bar:hidden" },
  { from: 26, button: "@max-[26rem]/bar:hidden" },
  { from: 32, button: "@max-[32rem]/bar:hidden" },
] as const;

/** How wide letters are, in parts of the font's size: an i, an M, a Chinese letter, a capital, all others. */
const letters: readonly [RegExp, number][] = [
  [/[\s.,:;'’!|()ijlfrtIїі]/, 0.35],
  [/[mwMW@&ШЩЖЮЫФМшщжюыфмώω]/, 0.9],
  [/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/, 1.02],
  [/\p{Lu}/u, 0.7],
  [/[\u0370-\u04ff]/, 0.6],
  [/[\s\S]/u, 0.57],
];

/** About how wide a word is in the bar, in rem. */
const widthOf = ({ label }: HeaderLink) =>
  0.875 *
  Array.from(label).reduce(
    (sum, letter) => sum + (letters.find(([kind]) => kind.test(letter))?.[1] ?? 0),
    0,
  );

/**
 * Whether all links fit goes by their words, not by the kind of device. It is worked out here and not
 * measured in the browser, so a server writes the same bar, and nothing in it changes when the script comes.
 */
function roomFor({
  logo,
  links,
  align,
  actions,
  hasTools,
}: {
  logo: number;
  links: readonly HeaderLink[];
  align: "start" | "center" | "end";
  actions: readonly HeaderLink[];
  hasTools: boolean;
}) {
  // Beside the logo: what a link and a button have around their words.
  const middle = links.reduce((sum, link) => sum + widthOf(link) + 1.75, 0);
  const end = actions.reduce((sum, link) => sum + widthOf(link) + 2.5, hasTools ? 3 : 0);
  // Links in the middle need as much on one side as on the other.
  return middle + 2.5 + (align === "center" ? 2 * Math.max(logo, end) : logo + end);
}

/** The bar on top of a website: a logo, a handful of links, two buttons. On a phone a sheet has the links. */
export function SiteHeaderSimple({
  brand = ourBrand,
  home = "/",
  logoWidth = 8,
  links = ourLinks,
  align = "start",
  tools,
  signIn = ourSignIn,
  start = ourStart,
  account,
  pending = false,
  labels: ownLabels,
  path,
  width = "lg",
  className,
  ...props
}: SiteHeaderSimpleProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isOut = !account && !pending;
  const hasLinks = links.length > 0;
  const actions = isOut ? [signIn, start].filter((action) => action !== null) : [];
  const need = roomFor({ logo: logoWidth, links, align, actions, hasTools: Boolean(tools) });
  // The page's two edges come on top, and are wider on a wide page.
  const step =
    (need <= widest[width] && steps.find(({ from }) => from >= need + (from > 60 ? 4 : 3))) ||
    never;
  // Without links two short buttons fit on every phone, and long ones go into a sheet there.
  const hasSheet = hasLinks || (actions.length > 1 && need > 21);
  const signInFrom = step === never ? "@max-[48rem]/bar:hidden" : step.links;
  // Beside the logo, the button of the sheet and the page's two edges.
  const buttonRoom = start ? widthOf(start) + logoWidth + (tools ? 11 : 8) : 0;
  const buttonFrom = buttonSteps.find(({ from }) => from >= buttonRoom)?.button ?? signInFrom;

  return (
    <Navbar
      height="lg"
      path={path}
      width={width}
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
            step.links,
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
              className={cn(
                buttonVariants({ variant: "ghost" }),
                hasSheet && signInFrom,
                "noscript:inline-flex",
              )}
            >
              {signIn.label}
            </a>
          )}
          {isOut && start && (
            <a
              href={start.href}
              className={cn(buttonVariants(), hasSheet && buttonFrom, "noscript:inline-flex")}
            >
              {start.label}
            </a>
          )}
          {hasSheet && (
            <MobileNav path={path}>
              <MobileNavTrigger
                label={labels.menu}
                className={cn("-me-2.5 noscript:hidden", step.menu)}
              />
              <MobileNavContent title={brand} closeLabel={labels.close}>
                {hasLinks && (
                  <MobileNavList label={labels.main}>
                    {links.map(({ label, href }) => (
                      <MobileNavLink key={label} href={href}>
                        {label}
                      </MobileNavLink>
                    ))}
                  </MobileNavList>
                )}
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
