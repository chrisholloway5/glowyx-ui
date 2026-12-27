import { RecipientsField } from "glowyx-ui";

export function Lines() {
  return (
    <div style={{ fontFamily: "Arial", padding: 16, maxWidth: 520 }}>
      <RecipientsField
        inside={["example.com"]}
        defaultValue={{
          to: [
            { name: "Ana Silva", address: "ana@example.com" },
            { address: "a.very.long.address.that.goes.on@a-long-domain-name.example.org" },
          ],
        }}
        defaultShowCc
      />
    </div>
  );
}

export function Many() {
  return (
    <form data-testid="form" style={{ fontFamily: "Arial", padding: 16, maxWidth: 520 }}>
      <RecipientsField
        name={{ to: "to" }}
        defaultValue={{
          to: Array.from({ length: 30 }, (_, at) => ({ address: `person${at}@example.com` })),
        }}
      />
      <button type="button">Save</button>
    </form>
  );
}
