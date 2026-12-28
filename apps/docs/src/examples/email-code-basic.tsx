import { EmailCode, EmailFrame, EmailHeading, EmailSection, EmailText } from "glowyx-ui";

export default function EmailCodeBasic() {
  return (
    <EmailFrame title="Sign in to Tern" className="w-full">
      <EmailSection>
        <EmailHeading>Sign in to Tern</EmailHeading>
        <EmailText>Type this code into the page that asked for it.</EmailText>
        <EmailCode
          code="481920"
          minutes={10}
          note="We never ask you for it, by email or on the phone."
          site="tern.example"
        />
        <EmailText size="sm" tone="muted">
          You didn't try to sign in? Then you can leave this email alone.
        </EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
