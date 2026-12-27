import { LanguageSwitcher, type LanguageSwitcherProps } from "glowyx-ui";
import { type ReactNode, useState } from "react";

const eight = ["en", "de", "es", "fr", "pt-BR", "ar", "hi", "ja"];
const many = [
  ...["ar", "bg", "cs", "da", "de", "el", "en", "es", "et", "fi", "fr", "he", "hi", "hu", "id"],
  ...["it", "ja", "ko", "lt", "nl", "pl", "pt-BR", "ro", "sv", "th", "tr", "uk", "vi", "zh-Hans"],
];
const offers = [
  { code: "da" },
  { code: "de", suggestion: "Diese Seite gibt es auch auf Deutsch" },
  { code: "en", suggestion: "This page is also there in English" },
];

const root = { "data-glowyx-language-switcher": "" };

function Switcher(props: Partial<LanguageSwitcherProps>) {
  const [language, setLanguage] = useState(props.value ?? "en");
  return (
    <LanguageSwitcher
      languages={eight}
      {...props}
      {...root}
      value={language}
      onValueChange={setLanguage}
    />
  );
}

/** A bar as on top of a page, which is a containing block for all that is fixed in it. */
const Bar = ({ children }: { children: ReactNode }) => (
  <>
    <header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        padding: 8,
        backdropFilter: "blur(4px)",
        borderBottom: "1px solid",
      }}
    >
      <a href="#start">Start</a>
      {children}
    </header>
    <main style={{ padding: 16, height: 1600 }}>
      <button type="button">In the page</button>
      <p>Tickets are sold at the door.</p>
    </main>
  </>
);

const at = (code: string) => `#${code}`;

export const Plain = () => (
  <Bar>
    <Switcher />
  </Bar>
);
export const Links = () => (
  <Bar>
    <LanguageSwitcher languages={eight} value="en" hrefFor={at} {...root} />
  </Bar>
);
export const Many = () => (
  <Bar>
    <Switcher languages={many} />
  </Bar>
);
export const ManyLinks = () => (
  <Bar>
    <LanguageSwitcher languages={many} value="en" hrefFor={at} {...root} />
  </Bar>
);
/** Eight in a row, with less room than they need. */
export const Row = () => (
  <main style={{ padding: 16 }}>
    <LanguageSwitcher variant="inline" languages={eight} value="en" hrefFor={at} {...root} />
  </main>
);
export const Fields = () => (
  <main style={{ padding: 16, display: "grid", gap: 16, width: 260 }}>
    <Switcher variant="select" />
    <Switcher variant="select" languages={many} />
  </main>
);
export const Offer = () => (
  <Bar>
    <Switcher languages={offers} value="da" suggest />
  </Bar>
);
/** At the end of a long page, with an address for each. */
export const OfferBelow = () => (
  <main style={{ padding: 16 }}>
    <button type="button">In the page</button>
    <p style={{ height: 1600 }}>A long text.</p>
    <LanguageSwitcher
      variant="inline"
      languages={offers}
      value="da"
      suggest
      hrefFor={at}
      {...root}
    />
  </main>
);
