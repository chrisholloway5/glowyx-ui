import { SequenceDiagram } from "glowyx-ui";

export default function SequenceDiagramGroups() {
  return (
    <SequenceDiagram
      label="Paying for an order"
      actors={[
        { id: "shop", label: "Shop", kind: "system" },
        { id: "payments", label: "Payments", kind: "system" },
        { id: "bank", label: "Bank", kind: "system" },
        { id: "mail", label: "Mail", kind: "system" },
      ]}
      steps={[
        { from: "shop", to: "payments", text: "Charge the card" },
        {
          group: "loop",
          label: "up to three times",
          steps: [
            { from: "payments", to: "bank", text: "Ask for the money" },
            { from: "bank", to: "payments", text: "Busy", kind: "lost", note: "After 10 seconds" },
          ],
        },
        {
          group: "if",
          label: "the bank agrees",
          steps: [
            { from: "payments", to: "shop", text: "Paid", kind: "answer" },
            { from: "shop", to: "mail", text: "Send the receipt", kind: "async" },
          ],
          else: [{ from: "payments", to: "shop", text: "Declined", kind: "answer" }],
        },
        { note: "Shop and Mail share one address book", over: ["shop", "mail"] },
      ]}
      className="w-full"
    />
  );
}
