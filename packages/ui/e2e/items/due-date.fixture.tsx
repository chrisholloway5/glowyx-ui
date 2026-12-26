// Deadlines in rows, in a narrow place and at midnight, for due-date.spec.ts.
import { DateSettingsProvider, DueDate } from "glowyx-ui";

const zone = { locale: "en-GB", timeZone: "Europe/London" };
const title = "Send the slides of the whole conference to Mina before she leaves";

export const Rows = () => (
  <div style={{ width: 320 }}>
    {(["text", "icon", "badge"] as const).map((variant) => (
      <div key={variant} style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <span data-testid={`title-${variant}`}>{title}</span>
        <DueDate {...zone} variant={variant} value="2036-06-14" data-testid={variant} />
      </div>
    ))}
    <div style={{ width: 90 }}>
      <DueDate {...zone} variant="badge" format="both" value="2036-06-18" data-testid="narrow" />
    </div>
  </div>
);

export const Midnight = () => (
  <DateSettingsProvider {...zone}>
    <DueDate value="2036-06-16" data-testid="day" />
    <DueDate value="2036-06-16T22:45:00Z" data-testid="moment" />
  </DateSettingsProvider>
);

/** Without a zone: it is the server's at first, and then the reader's. */
export const Anywhere = () => (
  <>
    <DueDate locale="en-GB" value="2036-06-16" now="2036-06-16T20:00:00Z" data-testid="day" />
    <DueDate locale="en-GB" value="2036-06-17T09:00:00Z" data-testid="moment" />
  </>
);

export const Mixed = () => (
  <p>
    <DueDate {...zone} variant="icon" value="2036-06-14" data-testid="icon" />
  </p>
);
