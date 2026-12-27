import { EmailFoot, EmailFrame, EmailHeading, EmailSection, EmailText } from "glowyx-ui";

export default function EmailFootService() {
  return (
    <EmailFrame
      title="Your receipt"
      className="w-full"
      foot={
        <EmailFoot
          kind="service"
          sender={{ name: "Kestrel Planner Ltd", address: "18 Weir Street, Fallowby FB1 3AN" }}
          reason="This is about your account, so it comes even without our news."
          links={[
            { label: "Your bills", href: "https://kestrel.example/bills" },
            { label: "Help", href: "https://kestrel.example/help" },
          ]}
        />
      }
    >
      <EmailSection>
        <EmailHeading>Thank you, we have your payment</EmailHeading>
        <EmailText>€24.00 for April, paid by card on 1 April 2026.</EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
