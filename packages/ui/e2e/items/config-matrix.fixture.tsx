import { ConfigMatrix, type ConfigSetting } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const places = [
  { id: "test", label: "Test" },
  { id: "staging", label: "Staging" },
  { id: "live", label: "Live", protected: true },
];
const start: ConfigSetting[] = [
  { key: "TIMEOUT_SECONDS", values: { test: "30", staging: "30", live: "60" } },
  { key: "BANNER", values: { test: "", staging: null } },
  ...Array.from({ length: 20 }, (_, at) => ({
    key: `ROW_${at}`,
    values: { test: "1", staging: "1", live: "1" },
  })),
];

function Matrix() {
  const [settings, setSettings] = useState(start);
  return (
    <div style={{ padding: 16 }}>
      <ConfigMatrix
        places={places}
        settings={settings}
        onChange={(key, place, value) =>
          setSettings((last) =>
            last.map((setting) =>
              setting.key === key
                ? { ...setting, values: { ...setting.values, [place]: value } }
                : setting,
            ),
          )
        }
      />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Matrix />);
