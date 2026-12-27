import {
  EmailFoot,
  EmailFrame,
  EmailHeading,
  EmailImage,
  EmailLink,
  EmailList,
  EmailLogo,
  EmailSection,
  EmailText,
  renderEmail,
} from "glowyx-ui";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><path fill="${color}" d="M0 0h600v300H0z"/></svg>`,
  )}`;

const parts = (
  <>
    <EmailSection padding="none">
      <EmailImage
        src={picture("#8a6238")}
        srcDark={picture("#e8d9c3")}
        alt="A loaf"
        width={600}
        height={300}
        rounded={false}
      />
    </EmailSection>
    <EmailSection>
      <EmailLogo
        name="The Alder Street Bakery"
        src="data:image/png;base64,"
        width={120}
        height={32}
      />
      <EmailHeading>Your bread is on its way</EmailHeading>
      <EmailText>
        Its address:
        https://alder.example/orders/2041/and-a-name-that-no-line-of-a-phone-has-room-for
      </EmailText>
      <EmailImage
        src="data:image/png;base64,"
        alt="A picture that a program blocks, with words that take more than a line of a narrow phone"
        width={544}
        height={272}
      />
      <EmailList items={["Two loaves of rye"]} />
      <EmailText>
        <EmailLink href="https://alder.example/orders/2041">See your order</EmailLink>
      </EmailText>
    </EmailSection>
  </>
);
const foot = (
  <EmailFoot
    kind="service"
    sender={{ name: "Alder Bakery", address: "4 Mill Lane\nBrindlemoor" }}
    links={[{ label: "Help", href: "https://alder.example/help" }]}
    social={[
      { label: "Photogram", href: "https://p.example/alder", icon: "data:image/png;base64," },
      { label: "Fernbook", href: "https://f.example/alder", icon: picture("#8a6238") },
    ]}
  />
);

/** Writes the mails as they are sent, so that a test can open them as a page of their own. */
function App() {
  const [sent, setSent] = useState<string[]>([]);
  useEffect(() => {
    const frame = (dir: "ltr" | "rtl") => (
      <EmailFrame title="Your order" preview="It arrives on Friday." dir={dir} foot={foot}>
        {parts}
      </EmailFrame>
    );
    Promise.all([renderEmail(frame("ltr")), renderEmail(frame("rtl"))]).then((mails) =>
      setSent(mails.map(({ html }) => html)),
    );
  }, []);
  return sent.map((html, at) => (
    <textarea key={html} aria-label={at ? "rtl" : "ltr"} readOnly value={html} />
  ));
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
