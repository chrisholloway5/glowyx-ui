import { cn } from "cn";
import { Link } from "glowyx-ui";
import type { ReactNode } from "react";
import { site } from "@/content/site";

export interface WithoutScriptsProps {
  /** What people get by mail in place of the form: "and we begin your plan". */
  instead: string;
  className?: string;
  /** The form, or the section with it. */
  children: ReactNode;
}

/** A form that is only there with scripts, as nobody would get what it holds. Without them your address is there. */
export function WithoutScripts({ instead, className, children }: WithoutScriptsProps) {
  return (
    <>
      <p className={cn("hidden text-pretty noscript:block", className)}>
        This form needs JavaScript. Write to{" "}
        <Link href={`mailto:${site.email}`} className="text-inherit underline">
          {site.email}
        </Link>
        , {instead}.
      </p>
      <div className="noscript:hidden">{children}</div>
    </>
  );
}
