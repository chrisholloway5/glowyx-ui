import { Link } from "glowyx-ui";
import type { ComponentPropsWithoutRef } from "react";
import { site } from "@/content/pages";

/** How somebody can order whose browser runs no scripts: by letter or on the telephone. */
export function ByLetter({ children, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div {...props}>
      {children}
      <p>
        <Link href={`mailto:${site.email}`}>{site.email}</Link>,{" "}
        <Link href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</Link>
      </p>
    </div>
  );
}
