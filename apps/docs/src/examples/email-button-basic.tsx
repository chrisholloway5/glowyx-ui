import { EmailButton, EmailFrame, EmailHeading, EmailSection, EmailText } from "glowyx-ui";

export default function EmailButtonBasic() {
  return (
    <EmailFrame title="Your order is on its way" className="w-full">
      <EmailSection>
        <EmailHeading>Your order is on its way</EmailHeading>
        <EmailText>It left us this morning, and should be with you on Thursday.</EmailText>
        <EmailButton href="https://alder.example/orders/2041">Follow the parcel</EmailButton>
      </EmailSection>
    </EmailFrame>
  );
}
