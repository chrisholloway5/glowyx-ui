import {
  EmailButton,
  EmailCode,
  EmailFacts,
  EmailFoot,
  EmailFrame,
  EmailHeading,
  EmailSection,
  EmailText,
  renderEmail,
} from "glowyx-ui";
import { front, site } from "@/content/site";
import { type Letter, letterOf, type Mail } from "./letters";

/** The colours of the house, by day and at night. Mail programs know no variables, so they stand here as they are. */
const theme = {
  background: "#ece4d8",
  card: "#ffffff",
  text: "#231f1a",
  muted: "#625b51",
  primary: site.colour,
  primaryText: "#ffffff",
  border: "#d8cdbc",
  radius: 0,
  font: "Verdana, Geneva, sans-serif",
};
const dark = {
  background: "#1d1a17",
  card: "#2a2622",
  text: "#f5f1ea",
  muted: "#b9b0a3",
  primary: "#a5b4fc",
  primaryText: "#1b1a3a",
  border: "#45403a",
};

function LetterFrame({ letter, origin }: { letter: Letter; origin: string }) {
  const { preview, title, words, button, code, facts, note } = letter;
  return (
    <EmailFrame
      title={letter.subject}
      preview={preview}
      lang={site.locale}
      theme={theme}
      dark={dark}
      foot={
        <EmailFoot
          kind="service"
          align="start"
          sender={{ name: site.name, address: site.address }}
          reason="You get this because it is about your account. It can’t be unsubscribed from."
          links={[
            { label: "Help", href: `${origin}${front.help.href}` },
            { label: "Privacy", href: `${origin}${front.privacy.href}` },
          ]}
        />
      }
    >
      <EmailSection padding="lg">
        <EmailText tone="muted" size="sm">
          {site.name}
        </EmailText>
        <EmailHeading>{title}</EmailHeading>
        {words.map((text) => (
          <EmailText key={text}>{text}</EmailText>
        ))}
        {code && <EmailCode code={code.is} minutes={code.minutes} preview="hidden" />}
        {facts && <EmailFacts facts={facts} />}
        {button && (
          <EmailButton href={button.href} width="full" fallback>
            {button.label}
          </EmailButton>
        )}
        <EmailText tone="muted" size="sm">
          {note}
        </EmailText>
      </EmailSection>
    </EmailFrame>
  );
}

/** A mail as it is sent: the subject, and the same words as HTML and as text. Send both. */
export async function renderMail(mail: Mail, origin = new URL(site.url).origin) {
  const letter = letterOf(mail, origin);
  const written = await renderEmail(<LetterFrame letter={letter} origin={origin} />);
  return { subject: letter.subject, ...written };
}
