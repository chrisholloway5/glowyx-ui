"use client";

import { nav } from "../generated/nav";
import { docsHref, type NavPage } from "./nav";
import { SiteLink } from "./site-link";

/** Every page of a drawn piece, by the first letter of its name. */
function byLetter(): [letter: string, pages: NavPage[]][] {
  const letters = new Map<string, NavPage[]>();
  const pages = nav
    .flatMap((category) => category.pages)
    .filter(([path]) => path.startsWith("components/"))
    .sort((a, b) => a[1].localeCompare(b[1], "en"));
  for (const page of pages) {
    const letter = page[1].charAt(0).toUpperCase();
    letters.set(letter, [...(letters.get(letter) ?? []), page]);
  }
  return [...letters];
}

/** All components as plain links. Their names come from the sidebar's list, which the browser has already. */
export function PieceIndex() {
  return (
    <div className="piece-index">
      {byLetter().map(([letter, pages]) => (
        <section key={letter} aria-label={letter}>
          <h3>{letter}</h3>
          <ul>
            {pages.map(([path, title]) => (
              <li key={path}>
                <SiteLink href={docsHref(path)}>{title}</SiteLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
