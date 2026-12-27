import { AccessListAdd } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ maxWidth: 640 }}>
      <AccessListAdd
        rights={[{ id: "view", label: "Can view and comment on everything in the folder" }]}
        picker={({ onValueChange }) => (
          <button type="button" onClick={() => onValueChange(["a"])}>
            Choose Ana
          </button>
        )}
        onAdd={() => {}}
      />
    </div>,
  );
