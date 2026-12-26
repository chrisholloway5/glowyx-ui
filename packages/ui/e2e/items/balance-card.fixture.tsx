import { BalanceCard, BalanceCardActions, type BalanceCardProps } from "glowyx-ui";

const now = "2026-12-26T12:00:00Z";

const Card = (props: Partial<BalanceCardProps>) => (
  <BalanceCard
    name="Everyday"
    balance="1240.50"
    available="1190.50"
    currency="EUR"
    locale="en-IE"
    {...props}
  />
);

export const Kept = () => (
  <div style={{ display: "grid", gap: 16, padding: 16, maxWidth: 400 }}>
    <Card storageKey="figures" />
    <Card name="Savings" balance="900.00" available={null} storageKey="figures" />
  </div>
);

export const Opens = () => (
  <div style={{ padding: 16, maxWidth: 400 }}>
    <Card href="#everyday" number="IE29AIBK93115212345678" fullNumber>
      <BalanceCardActions>
        <button type="button">Send</button>
      </BalanceCardActions>
    </Card>
  </div>
);

/** One word of forty wide letters. */
const wide = "W".repeat(40);

export const Narrow = () => (
  <div id="narrow" style={{ display: "grid", gap: 16, width: 220 }}>
    {(["sm", "md", "lg"] as const).map((size) => (
      <Card
        key={size}
        size={size}
        name={wide}
        kind={wide}
        balance="-1234567890123.45"
        available="9876543210123.45"
        figures={[{ label: wide, amount: "1234567890123.45", signed: true }]}
        number="IE29AIBK93115212345678"
        fullNumber
        updatedAt="2026-12-20T12:00:00Z"
        now={now}
        chart={<div style={{ width: 600, height: 30, background: "currentColor" }} />}
      />
    ))}
  </div>
);
