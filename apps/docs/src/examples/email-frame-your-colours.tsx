import { EmailFrame, EmailHeading, EmailLink, EmailSection, EmailText } from "glowyx-ui";

export default function EmailFrameYourColours() {
  return (
    <EmailFrame
      title="The garden opens on Saturday"
      className="w-full"
      theme={{
        background: "#eef3ea",
        text: "#1d2a1c",
        muted: "#4c5c4a",
        link: "#2c6a32",
        border: "#d3dfcd",
        radius: 4,
        font: "Georgia, 'Times New Roman', serif",
      }}
      dark={{ background: "#0e140d", card: "#172016", link: "#9fd39a", border: "#33412f" }}
    >
      <EmailSection padding="lg" align="center">
        <EmailHeading>The garden opens on Saturday</EmailHeading>
        <EmailText>
          The magnolias are early this year. Come before eleven and you have them to yourself.
        </EmailText>
        <EmailText>
          <EmailLink href="https://fernhollow.example/visit">Plan your visit</EmailLink>
        </EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
