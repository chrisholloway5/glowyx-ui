import { EmailDivider, EmailFoot, EmailFrame, EmailSection, EmailText } from "glowyx-ui";

export default function EmailFootStart() {
  return (
    <EmailFrame title="A letter from the garden" variant="plain" width={480} className="w-full">
      <EmailSection>
        <EmailText>The magnolias are early this year. Come before eleven.</EmailText>
        <EmailDivider space={0} />
      </EmailSection>
      <EmailFoot
        align="start"
        sender={{ name: "Fernhollow Garden", address: "The Old Lodge, Fernhollow FH4 9TT" }}
        reason="You get this letter four times a year."
        unsubscribe="https://fernhollow.example/unsubscribe?id=31"
        labels={{ unsubscribe: "End these letters" }}
      />
    </EmailFrame>
  );
}
