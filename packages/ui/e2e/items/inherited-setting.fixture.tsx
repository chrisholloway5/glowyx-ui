import { InheritedSetting, Switch } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ maxWidth: 640 }}>
      <InheritedSetting
        above={{ value: false, from: "Hauptverwaltungsstandortkonfiguration" }}
        format={(value) => (value ? "on" : "off")}
      >
        {({ value, onValueChange }) => (
          <Switch aria-label="Mail" checked={value} onCheckedChange={onValueChange} />
        )}
      </InheritedSetting>
    </div>,
  );
