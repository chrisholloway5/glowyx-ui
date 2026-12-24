import { Callout, CalloutContent, CalloutTitle } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type callout from "../content/items/callout.ts";

export default function CalloutVariant({ tone, variant, size }: CombinationOf<typeof callout>) {
  return (
    <Callout tone={tone} variant={variant} size={size} className="w-64 max-w-full">
      <CalloutTitle>Drafts are shared</CalloutTitle>
      <CalloutContent>Everyone in your team can read them.</CalloutContent>
    </Callout>
  );
}
