import { TwoPersonRelease } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const change = {
  id: "1",
  title: "Change the account",
  maker: { id: "mara", name: "Mara" },
  at: "2026-05-02T09:00:00Z",
  fields: [{ name: "iban", label: "IBAN", before: "", after: `DE${"0123456789".repeat(5)}` }],
};

function Both() {
  return (
    <>
      <div style={{ width: 640 }} data-testid="wide">
        <TwoPersonRelease change={change} self="ben" />
      </div>
      <div style={{ width: 288 }} data-testid="narrow">
        <TwoPersonRelease change={change} self="ben" />
      </div>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Both />);
