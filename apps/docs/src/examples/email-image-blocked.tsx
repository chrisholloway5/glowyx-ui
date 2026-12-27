import { EmailFrame, EmailHeading, EmailImage, EmailSection } from "glowyx-ui";

/** No picture is found here, as in a program that asks before it loads any. */
const blocked = "data:image/png;base64,";

export default function EmailImageBlocked() {
  return (
    <EmailFrame title="New this week" className="w-full">
      <EmailSection>
        <EmailHeading>New this week</EmailHeading>
        <EmailImage
          src={blocked}
          alt="A loaf of rye with four cuts in its crust"
          width={544}
          height={200}
        />
      </EmailSection>
    </EmailFrame>
  );
}
