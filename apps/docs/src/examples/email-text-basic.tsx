import {
  EmailDivider,
  EmailFrame,
  EmailHeading,
  EmailLink,
  EmailSection,
  EmailText,
} from "glowyx-ui";

export default function EmailTextBasic() {
  return (
    <EmailFrame title="Your table is booked" className="w-full">
      <EmailSection>
        <EmailHeading>Your table is booked</EmailHeading>
        <EmailText size="lg">Friday, 9 April at 19:30, for four.</EmailText>
        <EmailText>
          We keep it for a quarter of an hour. If your plans change,{" "}
          <EmailLink href="https://tern.example/b/81">change or cancel it</EmailLink> until Friday
          noon.
        </EmailText>
        <EmailDivider />
        <EmailHeading level={2}>How to find us</EmailHeading>
        <EmailText>The door is in the yard behind the bookshop, up the iron stairs.</EmailText>
        <EmailText size="sm" tone="muted">
          There is a lift too: ring at number 4.
        </EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
