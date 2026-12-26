import {
  RegionPicker,
  RegionPickerContent,
  RegionPickerNotice,
  type RegionPickerProps,
  RegionPickerTrigger,
  type RegionPickerValue,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";

const regions = [
  { country: "DE", languages: ["de", "en"], currencies: ["EUR"] },
  { country: "CH", languages: ["de", "fr", "it", "en"], currencies: ["CHF", "EUR"] },
  { country: "GB", languages: ["en"], currencies: ["GBP", "EUR"] },
  { country: "EG", languages: ["ar", "en"], currencies: ["EGP"] },
  { country: "JP", languages: ["ja"], currencies: ["JPY"] },
  // The longest names there are.
  { country: "GS", languages: ["en"], currencies: ["GBP"] },
  { country: "BA", languages: ["bs", "hr", "sr-Cyrl"], currencies: ["BAM"] },
];
const codes = ["AT", "BE", "BG", "CH", "CZ", "DE", "DK", "EE", "ES", "FI", "FR", "GB", "GR", "HR"];
const shops = codes.map((country) => ({
  country,
  languages: country === "CH" ? ["de", "fr", "it", "rm"] : ["en"],
  currencies: ["EUR"],
  href: `#${country}`,
}));

/** A bar as on top of a page, with the picker at its end. */
const Bar = ({ children }: { children: ReactNode }) => (
  <>
    <header style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: 8 }}>
      <a href="#start">Start</a>
      {children}
    </header>
    <main style={{ padding: 16, height: 1400 }}>
      <button type="button">In the page</button>
    </main>
  </>
);

function Picker(props: Partial<RegionPickerProps>) {
  const [value, setValue] = useState<RegionPickerValue>({
    country: "CH",
    language: "en",
    currency: "CHF",
  });
  const [times, setTimes] = useState(0);
  return (
    <>
      <RegionPicker
        regions={regions}
        first={["CH"]}
        locale="en"
        {...props}
        value={value}
        onValueChange={async (next) => {
          await new Promise((done) => setTimeout(done, 200));
          setTimes((before) => before + 1);
          setValue(next);
        }}
      />
      <output hidden data-testid="said">
        {`${times} ${Object.values(value).join(" ")}`}
      </output>
    </>
  );
}

export const Fields = () => (
  <Bar>
    <Picker />
  </Bar>
);
export const InADialog = () => (
  <Bar>
    <Picker variant="dialog" />
  </Bar>
);
/** A server that says no, after a while in which one can press a lot. */
const refuse = async () => {
  await new Promise((done) => setTimeout(done, 1200));
  throw new Error("offline");
};
const Failing = (props: Partial<RegionPickerProps>) => (
  <Bar>
    <RegionPicker
      regions={regions}
      locale="en"
      defaultValue={{ country: "CH", language: "en", currency: "CHF" }}
      onValueChange={refuse}
      {...props}
    />
  </Bar>
);
export const Fails = () => <Failing />;
export const FailsInADialog = () => <Failing variant="dialog" />;
export const One = () => (
  <Bar>
    <Picker fields={["currency"]}>
      <RegionPickerTrigger show="code" />
      <RegionPickerContent />
    </Picker>
  </Bar>
);
export const Shops = () => (
  <Bar>
    <Picker variant="dialog" regions={shops} />
  </Bar>
);
export const InThePage = () => (
  <div style={{ padding: 16 }}>
    <Picker variant="inline" />
  </div>
);
export const Notice = () => (
  <>
    <RegionPickerNotice
      suggested={{ country: "BA", language: "sr-Cyrl", currency: "BAM" }}
      rememberAs="region-notice"
      locale="en"
    />
    <Bar>
      <Picker />
    </Bar>
  </>
);
