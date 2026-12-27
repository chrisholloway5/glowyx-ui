import { askReason, ChangeReasonDialog, DialogHost } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = Array.from({ length: 10 }, (_, i) => `Line ${i + 1} of the old address`).join("\n");
const changes = [{ label: "Address", before: long, after: "x".repeat(80) }];

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <>
      <ChangeReasonDialog changes={changes} reasons={[{ id: "moved", label: "They moved" }]}>
        <button type="button">Change address</button>
      </ChangeReasonDialog>
      <button
        type="button"
        onClick={() => {
          void askReason({ title: "First?", changes });
          void askReason({ title: "Second?", changes });
        }}
      >
        Ask twice
      </button>
      <DialogHost />
    </>,
  );
