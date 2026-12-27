import { EmailFrame, EmailLink, EmailSection, EmailText } from "glowyx-ui";

export default function EmailFramePlain() {
  return (
    <EmailFrame title="About your first week" variant="plain" width={480} className="w-full">
      <EmailSection>
        <EmailText>Hello Jonas,</EmailText>
        <EmailText>
          a week ago you made your first project. What did you hope to do that you couldn't? One
          sentence helps me, and I read every answer.
        </EmailText>
        <EmailText>
          If you would rather talk,{" "}
          <EmailLink href="https://kestrel.example/talk">pick a time</EmailLink> that suits you.
        </EmailText>
        <EmailText>
          Marta
          <br />
          Kestrel Planner
        </EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
