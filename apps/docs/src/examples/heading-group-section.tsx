import { Heading, HeadingEyebrow, HeadingGroup, HeadingLead } from "glowyx-ui";

export default function HeadingGroupSection() {
  return (
    <HeadingGroup size="lg">
      <HeadingEyebrow variant="line">The garden</HeadingEyebrow>
      <Heading level={3}>Forty beds, and one of them is yours</Heading>
      <HeadingLead>
        Every member looks after a bed of eight square metres. Tools, water and advice are there for
        all, and the harvest stays with you.
      </HeadingLead>
    </HeadingGroup>
  );
}
