import {
  type EmailFact,
  EmailFacts,
  EmailFrame,
  EmailHeading,
  EmailLink,
  EmailSection,
} from "glowyx-ui";

const facts: EmailFact[] = [
  { label: "Order", value: "2041" },
  { label: "Placed on", value: "3 March 2027" },
  { label: "Goes to", value: "Ida Falk, 4 Mill Lane, Brindlemoor" },
  {
    label: "Questions",
    value: <EmailLink href="mailto:help@alder.example">help@alder.example</EmailLink>,
  },
];

export default function EmailLinesFacts() {
  return (
    <EmailFrame title="Your order" className="w-full">
      <EmailSection>
        <EmailHeading>Your order</EmailHeading>
        <EmailFacts facts={facts} columns={2} />
      </EmailSection>
      <EmailSection tone="muted">
        <EmailFacts facts={facts} />
      </EmailSection>
    </EmailFrame>
  );
}
