import {
  EmailButton,
  EmailButtonRow,
  EmailCode,
  EmailColumn,
  EmailColumns,
  EmailFacts,
  EmailFrame,
  EmailImage,
  EmailLines,
  EmailSection,
  EmailText,
  EmailTotals,
  renderEmail,
} from "glowyx-ui";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><path fill="#8a6238" d="M0 0h300v300H0z"/></svg>',
)}`;
const money = { currency: "EUR", locale: "en-IE" } as const;

const parts = (dir: "ltr" | "rtl") => (
  <EmailSection>
    <EmailText>What the test looks at:</EmailText>
    <EmailButton href="#pressed">Follow the parcel</EmailButton>
    <EmailButton href="#wide" width="full" variant="outline">
      The whole width
    </EmailButton>
    <EmailButtonRow align="center">
      <EmailButton href="#yes">Yes, I'm coming</EmailButton>
      <EmailButton href="#no" variant="outline">
        No, not this time
      </EmailButton>
    </EmailButtonRow>
    <EmailColumns widths="third-rest">
      <EmailImage src={picture} alt="The first" width={175} height={175} />
      <EmailText>The second</EmailText>
    </EmailColumns>
    <EmailColumns first="end" dir={dir}>
      <EmailText>Words of the turned</EmailText>
      <EmailImage src={picture} alt="Its picture" width={263} height={263} />
    </EmailColumns>
    <EmailColumns widths="thirds">
      {["Red", "Green", "Blue"].map((name) => (
        <EmailColumn key={name} tone="muted" id={name}>
          <EmailText size="sm">{name}</EmailText>
        </EmailColumn>
      ))}
    </EmailColumns>
    <EmailLines
      {...money}
      items={[
        {
          name: "Hand-thrown stoneware mug",
          detail: "Rust",
          quantity: 12,
          total: "1218.50",
          image: picture,
        },
        { name: "Geschirrspülmaschinenreiniger", total: "18.50", image: picture },
      ]}
    />
    <EmailTotals {...money} rows={[{ label: "Total", amount: "1237.00", strong: true }]} />
    <EmailFacts facts={[{ label: "Questions", value: "help-with-an-order@alder.example" }]} />
    <EmailCode code="481920" minutes={10} site="alder.example" />
  </EmailSection>
);

/** Writes the mails as they are sent, so that a test can open them as a page of their own. */
function App() {
  const [sent, setSent] = useState<string[]>([]);
  useEffect(() => {
    const frame = (dir: "ltr" | "rtl") =>
      renderEmail(
        <EmailFrame title="Parts" dir={dir}>
          {parts(dir)}
        </EmailFrame>,
      );
    Promise.all([frame("ltr"), frame("rtl")]).then((mails) =>
      setSent(mails.map(({ html }) => html)),
    );
  }, []);
  return sent.map((html, at) => (
    <textarea key={html} aria-label={at ? "rtl" : "ltr"} readOnly value={html} />
  ));
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
