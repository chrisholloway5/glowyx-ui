import { Link } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type link from "../content/items/link.ts";

export default function LinkVariant({ variant, tone, state }: CombinationOf<typeof link>) {
  return (
    <Link
      href={state === "disabled" ? undefined : "#link"}
      variant={variant}
      tone={tone}
      external={state === "external"}
    >
      Read the guide
    </Link>
  );
}
