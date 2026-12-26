import { EmailFrame, EmailHeading, EmailList, EmailSection, EmailText } from "glowyx-ui";

export default function EmailTextSteps() {
  return (
    <EmailFrame title="How to send it back" className="w-full">
      <EmailSection>
        <EmailHeading>How to send it back</EmailHeading>
        <EmailList
          ordered
          items={[
            "Put the lamp into its box, with the bulb taken out.",
            "Print the label, or have it printed at the counter.",
            "Hand it in at any post office until 30 April.",
          ]}
        />
        <EmailHeading level={2}>What we can't take back</EmailHeading>
        <EmailList items={["Bulbs that were opened", "Shades cut to your size"]} />
        <EmailText tone="muted">
          The money is on its way to you a day after the lamp is here.
        </EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
