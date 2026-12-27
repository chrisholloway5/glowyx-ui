import { BackLink } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type backLink from "../content/items/back-link.ts";

export default function BackLinkVariant(props: CombinationOf<typeof backLink>) {
  return (
    <BackLink href="/customers" {...props}>
      Back to Customers
    </BackLink>
  );
}
