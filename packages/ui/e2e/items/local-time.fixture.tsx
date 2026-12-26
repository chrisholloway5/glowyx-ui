import { LocalTime } from "glowyx-ui";
import { FittedWords } from "./fitted.js";

const time = {
  value: "2026-12-24T10:00:00Z",
  timeZone: "UTC",
  showZone: "never",
  zones: ["Asia/Tokyo"],
  locale: "en-GB",
} as const;

export const Fitted = () => (
  // Its digits are all as wide as each other, and those beside it have to be too.
  <div style={{ fontVariantNumeric: "tabular-nums" }}>
    <FittedWords
      ways={[
        <LocalTime key="as it is" {...time} />,
        <LocalTime key="without its room" className="mx-0 px-0" {...time} />,
      ]}
      plain="24 Dec 2026, 10:00"
    />
  </div>
);
