import { EmailCode, EmailFrame, EmailSection } from "glowyx-ui";

export default function EmailCodeLetters() {
  return (
    <EmailFrame title="Your gift card" className="w-full">
      <EmailSection>
        <EmailCode code="FERN7K2Q" label="Your gift card" size="lg" preview="shown" />
      </EmailSection>
    </EmailFrame>
  );
}
