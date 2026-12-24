import { Spinner } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type spinner from "../content/items/spinner.ts";

export default function SpinnerVariant(props: CombinationOf<typeof spinner>) {
  // One of so many need not say it: each is a picture here.
  return <Spinner {...props} decorative />;
}
