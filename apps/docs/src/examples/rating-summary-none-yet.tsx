import { Button, RatingSummary } from "glowyx-ui";

export default function RatingSummaryNoneYet() {
  return (
    <RatingSummary
      count={0}
      labels={{ none: "Nobody has reviewed this kettle yet." }}
      empty={<Button variant="outline">Write the first review</Button>}
    />
  );
}
