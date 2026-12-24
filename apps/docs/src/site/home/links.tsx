import type { ReactNode } from "react";
import { TextLink } from "../prose";
import { isThere } from "./facts";

/** A link in the front page's text. While the page it leads to has no words yet, plain text. */
export function To({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  if (!isThere(href)) return <span>{children}</span>;
  return (
    <TextLink href={href} className={className}>
      {children}
    </TextLink>
  );
}

export const allOf = "font-medium decoration-1 hover:decoration-2";

/** What stands under a thing on show: all others like it. */
export function AllOf({ href, children }: { href: string; children: ReactNode }) {
  return (
    <To href={href} className={allOf}>
      {children}
    </To>
  );
}
