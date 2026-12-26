import { buttonVariants } from "glowyx-ui";
import type { ReactNode } from "react";

/** A link that looks like a button: it leads somewhere, so it has to open in a new tab as links do. */
export function LinkButton({
  href,
  variant,
  size,
  className,
  children,
}: {
  href: string;
  variant?: "default" | "outline" | "ghost";
  size?: "sm" | "md";
  className?: string;
  children: ReactNode;
}) {
  return (
    <a href={href} className={buttonVariants({ variant, size, className })}>
      {children}
    </a>
  );
}
