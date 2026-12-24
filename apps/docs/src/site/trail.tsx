import { Fragment } from "react";
import { TextLink } from "./prose";

/** Where a page is, above its title: "Themes / Presets". Each step leads to what holds the page. */
export function Trail({ steps }: { steps: readonly (readonly [title: string, href: string])[] }) {
  return (
    <nav aria-label="Path" className="flex flex-wrap gap-x-2">
      {steps.map(([title, href], index) => (
        <Fragment key={href}>
          {index > 0 ? <span aria-hidden="true">/</span> : null}
          <TextLink href={href} className="not-hover:no-underline hover:text-foreground">
            {title}
          </TextLink>
        </Fragment>
      ))}
    </nav>
  );
}
