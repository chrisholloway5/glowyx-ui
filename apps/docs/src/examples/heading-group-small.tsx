import { Button, Heading, HeadingEyebrow, HeadingGroup, HeadingLead } from "glowyx-ui";

export default function HeadingGroupSmall() {
  return (
    <section className="grid w-full max-w-sm gap-4 rounded-xl border border-border bg-card p-6">
      <HeadingGroup size="sm">
        <HeadingEyebrow tone="muted">Newsletter</HeadingEyebrow>
        <Heading level={3}>What to sow this month</Heading>
        <HeadingLead>One letter on the first of each month, and nothing else.</HeadingLead>
      </HeadingGroup>
      <Button className="justify-self-start">Get the letter</Button>
    </section>
  );
}
