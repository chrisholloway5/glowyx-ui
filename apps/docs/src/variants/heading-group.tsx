import { Heading, HeadingEyebrow, HeadingGroup, HeadingLead } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type headingGroup from "../content/items/heading-group.ts";

export default function HeadingGroupVariant({
  size,
  align,
  eyebrow,
}: CombinationOf<typeof headingGroup>) {
  return (
    <HeadingGroup size={size} align={align} className="w-80 max-w-full">
      <HeadingEyebrow variant={eyebrow}>Pricing</HeadingEyebrow>
      <Heading level={3}>One price for all</Heading>
      <HeadingLead>No fee for a seat, and none for a guest.</HeadingLead>
    </HeadingGroup>
  );
}
