import type { ReactNode } from "react";
import { SiteLink } from "./site-link";

/**
 * A piece's picture and name. The whole tile leads to its page, but only the name is the link, so
 * that a screen reader hears that and no more. Its classes are in app/styles/nav.css.
 */
export function PieceTile({
  id,
  href,
  title,
  fresh = false,
  picture,
  plays = false,
  children,
}: {
  id: string;
  href: string;
  title: string;
  /** npm doesn't have it yet. */
  fresh?: boolean;
  picture?: ReactNode;
  /** It moves by itself, and does so here when it is pointed at (play-on-point.tsx). */
  plays?: boolean;
  children?: ReactNode;
}) {
  return (
    <li data-piece={id}>
      {picture ? (
        <div className="plate" data-plays={plays ? "" : undefined}>
          {picture}
        </div>
      ) : null}
      <div className="name">
        <SiteLink href={href}>{title}</SiteLink>
        {fresh ? <small>New</small> : null}
      </div>
      {children}
    </li>
  );
}
