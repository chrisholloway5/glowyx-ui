import { cn } from "cn";
import { Navbar, NavbarActions, NavbarBrand, type NavbarProps } from "glowyx-ui";
import type { ReactNode } from "react";
import {
  brand as ourBrand,
  foot as ourFoot,
  labels as ourLabels,
  links as ourLinks,
  type StageLink,
} from "./site-header-fullscreen-data";
import { FullscreenMenu } from "./site-header-fullscreen-menu";

export interface SiteHeaderFullscreenProps extends Omit<NavbarProps, "children"> {
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  /** Up to six. */
  links?: readonly StageLink[];
  foot?: typeof ourFoot;
  /** The ground of the open menu. `inverse` is dark in both modes. */
  stage?: "default" | "inverse";
  labels?: Partial<typeof ourLabels>;
}

/** A logo and the word Menu, and behind it a stage as large as the window with a few huge links. */
export function SiteHeaderFullscreen({
  brand = ourBrand,
  home = "/",
  links = ourLinks,
  foot = ourFoot,
  stage = "inverse",
  labels: ownLabels,
  path,
  width = "lg",
  className,
  ...props
}: SiteHeaderFullscreenProps) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <Navbar
      position="static"
      height="lg"
      width={width}
      {...props}
      className={cn("@container noscript:*:data-[slot=navbar-row]:flex-wrap", className)}
    >
      <NavbarBrand href={home} homeLabel={labels.home}>
        {brand}
      </NavbarBrand>
      <NavbarActions className="noscript:hidden">
        <FullscreenMenu
          brand={brand}
          home={home}
          links={links}
          foot={foot}
          stage={stage}
          path={path}
          width={width}
          labels={labels}
        />
      </NavbarActions>
      {/* Without scripts nothing opens, so the links stand below the logo. Search engines find them here too. */}
      <nav aria-label={labels.main} className="hidden basis-full noscript:block">
        <ul className="m-0 flex list-none flex-wrap gap-x-5 p-0">
          {links.map(({ label, href }) => (
            <li key={label} className="min-w-0">
              <a href={href} className="inline-block py-2 underline underline-offset-4">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </Navbar>
  );
}
