import { EmailFrame, EmailHeading, EmailLink, EmailSection, EmailText } from "glowyx-ui";

export default function EmailFrameBasic() {
  return (
    <EmailFrame
      title="Your order is on its way"
      preview="Two loaves of rye arrive on Friday, before noon."
      className="w-full"
    >
      <EmailSection>
        <EmailHeading>Your bread is on its way</EmailHeading>
        <EmailText>
          Hello Ines, we baked your two loaves of rye this morning. They arrive on Friday, before
          noon.
        </EmailText>
        <EmailText>
          Nobody at home?{" "}
          <EmailLink href="https://alder.example/orders/2041">Say where to leave them</EmailLink>{" "}
          until Thursday evening.
        </EmailText>
      </EmailSection>
      <EmailSection tone="muted" padding="sm">
        <EmailText size="sm" tone="muted">
          Bread keeps longest in a box with a little air, not in the fridge.
        </EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
