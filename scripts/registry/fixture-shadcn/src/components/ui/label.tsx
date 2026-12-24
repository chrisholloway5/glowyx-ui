// Stands in for shadcn's label: the same export, and none of the ones ours adds.
import type { ComponentProps } from "react";

function Label(props: ComponentProps<"label">) {
  // biome-ignore lint/a11y/noLabelWithoutControl: whoever uses it says which control it names
  return <label {...props} />;
}

export { Label };
