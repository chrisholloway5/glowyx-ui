import { EmailButton, EmailFrame, EmailHeading, EmailSection, EmailText } from "glowyx-ui";

export default function EmailButtonConfirm() {
  return (
    <EmailFrame title="Confirm your address" className="w-full">
      <EmailSection>
        <EmailHeading>Confirm your address</EmailHeading>
        <EmailText>One press, and your account is ready. The link holds for a day.</EmailText>
        <EmailButton
          href="https://tern.example/confirm?token=9f2c71e0a4d84be6"
          size="lg"
          width="full"
          fallback
        >
          This is my address
        </EmailButton>
      </EmailSection>
    </EmailFrame>
  );
}
