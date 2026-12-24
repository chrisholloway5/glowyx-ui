import { SkipLink } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type skipLink from "../content/items/skip-link.ts";

/** Out of the corner of the window, as wide as its words, and in sight without the focus. */
const shown = "static w-max max-w-none not-focus-within:not-active:[clip-path:none]";

const several = [
  { href: "#skip-link-one", label: "Skip to content" },
  { href: "#skip-link-several", label: "Skip to search" },
];

export default function SkipLinkVariant({ links }: CombinationOf<typeof skipLink>) {
  return (
    <div id={`skip-link-${links}`}>
      {links === "one" ? (
        <SkipLink className={shown} href="#skip-link-one" />
      ) : (
        <SkipLink className={shown} links={several} />
      )}
    </div>
  );
}
