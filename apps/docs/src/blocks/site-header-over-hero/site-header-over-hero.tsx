"use client";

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
} from "glowyx-ui";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import {
  type HeaderLink,
  action as ourAction,
  brand as ourBrand,
  labels as ourLabels,
  links as ourLinks,
} from "./site-header-over-hero-data";

export interface SiteHeaderOverHeroProps
  extends Omit<NavbarProps, "children" | "variant" | "position" | "tone" | "target"> {
  /**
   * The `id` of the section with the picture, at the top of the page. `null` for a page without one: the bar is
   * solid from the start then, and takes its room. Default `"picture"`.
   */
  over?: string | null;
  /** The words on the picture: `light` ones on a dark shade, or `dark` ones on a light shade. */
  tone?: "light" | "dark";
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  /** How wide the logo is, in rem. The links have the room that it leaves. Default 9, which is 144 px. */
  logoWidth?: number;
  links?: readonly HeaderLink[];
  action?: HeaderLink | null;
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
] as const;

/** More links than any bar has room for stay in the sheet at every width. */
const never = { from: Number.POSITIVE_INFINITY, links: "hidden", menu: "" };

/** How wide letters are, in parts of the font's size: an i, an M, a Chinese letter, a capital, all others. */
const letters: readonly [RegExp, number][] = [
  [/[\s.,:;'’!|()ijlfrtIїі]/, 0.35],
  [/[mwMW@&ШЩЖЮЫФМшщжюыфмώω]/, 0.9],
  [/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/, 1.02],
  [/\p{Lu}/u, 0.7],
  [/[\u0370-\u04ff]/, 0.6],
  [/[\s\S]/u, 0.57],
];

/** About how wide a word is in the bar, in rem, so that a server writes the same bar as the browser. */
const widthOf = ({ label }: HeaderLink) =>
  0.875 *
  Array.from(label).reduce(
    (sum, letter) => sum + (letters.find(([kind]) => kind.test(letter))?.[1] ?? 0),
    0,
  );

/** Whether the picture still reaches below the bar. The page says it first, and the picture itself from then on. */
function useIsOver(id: string | null, bar: RefObject<HTMLElement | null>, path?: string | null) {
  const [isOver, setIsOver] = useState(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a bar that stays has another picture on another page
  useEffect(() => {
    const header = bar.current;
    if (!id || !header) return;
    let look: IntersectionObserver | undefined;
    // Its height isn't a number of ours: long words and larger text make it grow.
    const size = new ResizeObserver(() => {
      look?.disconnect();
      const picture = document.getElementById(id);
      if (!picture) return setIsOver(false);
      const room = Math.round(header.offsetTop + header.offsetHeight);
      look = new IntersectionObserver(
        (seen) => setIsOver(seen[seen.length - 1]?.isIntersecting ?? false),
        { root: document, rootMargin: `-${room}px 0px 0px 0px` },
      );
      look.observe(picture);
    });
    size.observe(header);
    return () => {
      size.disconnect();
      look?.disconnect();
    };
  }, [id, path, bar]);
  return Boolean(id) && isOver;
}

/**
 * On the picture. The shade is 65 % of the ground, which leaves the words 4.5:1 on pure white and on pure black, so
 * they can be read as well where no script has turned the bar solid yet. It ends below the bar, and takes no presses.
 */
const shade =
  "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-bottom-8 before:-z-10 before:bg-background/65 before:mask-[linear-gradient(to_top,transparent,rgb(0_0_0/.16)_.5rem,rgb(0_0_0/.5)_1rem,rgb(0_0_0/.84)_1.5rem,#000_2rem)] before:transition-opacity before:duration-200 motion-reduce:before:transition-none forced-colors:before:hidden";
const onPicture =
  "border-transparent bg-transparent backdrop-blur-none after:hidden forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] [@media(prefers-reduced-transparency:reduce)]:bg-background";
const onPage =
  "border-border bg-background/90 backdrop-blur-md before:opacity-0 [@media(prefers-reduced-transparency:reduce)]:bg-background";

/** A bar that lies on the opening picture of a page, and gets a ground of its own once the picture has gone. */
export function SiteHeaderOverHero({
  over = "picture",
  tone = "light",
  brand = ourBrand,
  home = "/",
  logoWidth = 9,
  links = ourLinks,
  action = ourAction,
  labels: ownLabels,
  path,
  className,
  ...props
}: SiteHeaderOverHeroProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const bar = useRef<HTMLElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const isOver = useIsOver(over, bar, path) && !isOpen;
  if (!brand && !action && links.length === 0) return null;

  const button = action ? widthOf(action) + 2.5 : 0;
  // What a link has around its words, and the two edges of the page.
  const need = links.reduce((sum, link) => sum + widthOf(link) + 1.75, logoWidth + button + 5.5);
  const step = steps.find(({ from }) => from >= need) ?? never;
  // Beside the logo and the button of the sheet a long word has no room on a phone, and stands in the sheet.
  const actionFrom = logoWidth + button + 5.5 > 22 ? step.links : "";
  // The edge is drawn inside, so that the button is as wide on the picture as on the page.
  const actionLook = cn(
    buttonVariants(),
    isOver &&
      "inset-ring inset-ring-foreground/70 bg-transparent text-foreground shadow-none hover:bg-foreground/10",
  );

  return (
    <Navbar
      height="lg"
      path={path}
      {...props}
      ref={bar}
      variant={over ? "clear" : "line"}
      data-over={isOver ? "" : undefined}
      className={cn(
        "[container:bar/inline-size]",
        over && [shade, isOver ? onPicture : onPage],
        isOver && (tone === "light" ? "dark" : "light"),
        // Without scripts no sheet opens, so the links stand below the logo.
        "noscript:*:data-[slot=navbar-row]:flex-wrap",
        className,
      )}
    >
      {brand && (
        <NavbarBrand href={home} homeLabel={labels.home}>
          {brand}
        </NavbarBrand>
      )}
      {links.length > 0 && (
        <NavbarContent
          align="end"
          label={labels.main}
          className={cn(
            step.links,
            "noscript:@max-[48rem]/bar:order-last noscript:@max-[48rem]/bar:-ms-3 noscript:flex noscript:@max-[48rem]/bar:basis-full noscript:@max-[48rem]/bar:justify-start",
          )}
        >
          {links.map(({ label, href }) => (
            // On a picture the quiet grey of a link would be lost.
            <NavbarLink key={label} href={href} className="text-foreground">
              {label}
            </NavbarLink>
          ))}
        </NavbarContent>
      )}
      {(links.length > 0 || action) && (
        <NavbarActions>
          {action && (
            <a
              href={action.href}
              className={cn(actionLook, links.length > 0 && actionFrom, "noscript:inline-flex")}
            >
              {action.label}
            </a>
          )}
          {links.length > 0 && (
            <MobileNav path={path} open={isOpen} onOpenChange={setIsOpen}>
              <MobileNavTrigger
                label={labels.menu}
                className={cn("-me-2.5 text-foreground noscript:hidden", step.menu)}
              />
              <MobileNavContent title={brand} closeLabel={labels.close}>
                <MobileNavList label={labels.main}>
                  {links.map(({ label, href }) => (
                    <MobileNavLink key={label} href={href}>
                      {label}
                    </MobileNavLink>
                  ))}
                </MobileNavList>
                {action && (
                  <MobileNavFooter>
                    <a href={action.href} className={buttonVariants({ size: "lg" })}>
                      {action.label}
                    </a>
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
