import { AnchorHeading } from "glowyx-ui";
import { useId } from "react";
import type { CombinationOf } from "../content/item.ts";
import type headingAnchor from "../content/items/heading-anchor.ts";

export default function HeadingAnchorVariant(props: CombinationOf<typeof headingAnchor>) {
  // All of them stand on one page, where an id may be only once.
  const id = useId();
  return (
    // The sign shows itself under the mouse only, and here one should see it.
    <AnchorHeading
      {...props}
      id={id}
      level={3}
      className="ms-8 w-56 max-w-full [&_button]:opacity-100"
    >
      Install the package
    </AnchorHeading>
  );
}
