import { AccessExplainer } from "glowyx-ui";

export default function AccessExplainerDenied() {
  return (
    <AccessExplainer
      person={{ id: "mara", name: "Mara Lund" }}
      thing={{ name: "Payroll" }}
      right="open"
      result="denied"
      steps={[
        {
          id: "member",
          text: "Mara is a member of Finance",
          source: { kind: "group", label: "Finance", href: "#finance" },
          effect: "allow",
        },
        {
          id: "office",
          text: "Payroll opens only from the office",
          source: { kind: "rule", label: "Network rule", href: "#rules" },
          effect: "deny",
          decides: true,
        },
        {
          id: "guest",
          text: "Mara is not a guest, so the guest rule doesn't count",
          source: { kind: "rule", label: "Guests" },
          effect: "none",
        },
        {
          id: "own",
          text: "Nobody gave Mara a right of her own",
          source: { kind: "own", label: "Payroll" },
          effect: "none",
        },
      ]}
    />
  );
}
