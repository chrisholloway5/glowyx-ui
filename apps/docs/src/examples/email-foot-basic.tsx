import { EmailFoot, EmailFrame, EmailHeading, EmailSection, EmailText } from "glowyx-ui";

export default function EmailFootBasic() {
  return (
    <EmailFrame
      title="New this week"
      className="w-full"
      foot={
        <EmailFoot
          sender={{ name: "Alder Bakery", address: "4 Mill Lane\nBrindlemoor BM2 7QX" }}
          reason="You get this because you signed up on alder.example."
          unsubscribe="https://alder.example/unsubscribe?id=7"
          settings="https://alder.example/mails"
          links={[
            { label: "Read it in the browser", href: "https://alder.example/news/12" },
            { label: "Opening hours", href: "https://alder.example/visit" },
          ]}
        />
      }
    >
      <EmailSection>
        <EmailHeading>New this week: rye with caraway</EmailHeading>
        <EmailText>It rests for two days before it goes into the oven.</EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
