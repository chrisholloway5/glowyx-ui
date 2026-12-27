import { AccessExplainer, type AccessStep } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const steps: AccessStep[] = [
  {
    id: "a",
    text: "Anneliese-Katharina is a member of Finanzbuchhaltungsabteilungsleitung",
    source: { kind: "group", label: "Finanzbuchhaltungsabteilungsleitung", href: "#g" },
    effect: "allow",
  },
  {
    id: "b",
    text: "Only from the office",
    source: { kind: "rule", label: "Network rule" },
    effect: "deny",
    decides: true,
  },
  { id: "c", text: "Guests", source: { kind: "rule", label: "Guests" }, effect: "none" },
];

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ maxWidth: 640 }}>
      <AccessExplainer
        person={{ id: "a", name: "Anneliese-Katharina Oyelaran-Lindqvist" }}
        thing={{ name: "Gehaltsabrechnungsunterlagen" }}
        right="open"
        result="denied"
        steps={steps}
      />
    </div>,
  );
