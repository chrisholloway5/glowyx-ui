import { ChangeReasonDialog } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = Array.from({ length: 10 }, (_, i) => `Line ${i + 1} of the old address`).join("\n");

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <>
      <p>Address</p>
      <ChangeReasonDialog
        open
        changes={[{ label: "Address", before: long, after: "x".repeat(80) }]}
      />
    </>,
  );
