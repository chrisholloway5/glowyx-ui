"use client";

import { ConfigMatrix, type ConfigSetting } from "glowyx-ui";
import { useState } from "react";

const places = [
  { id: "test", label: "Test" },
  { id: "staging", label: "Staging" },
  { id: "live", label: "Live", protected: true },
];
const start: ConfigSetting[] = [
  { key: "TIMEOUT_SECONDS", values: { test: "30", staging: "30", live: "60" } },
  { key: "REGION", values: { test: "eu-north", staging: "eu-north", live: "eu-north" } },
  { key: "BANNER", values: { test: "", staging: null } },
];

export default function ConfigMatrixBasic() {
  const [settings, setSettings] = useState(start);
  const save = (key: string, place: string, value: string | null) =>
    setSettings((last) =>
      last.map((setting) =>
        setting.key === key
          ? { ...setting, values: { ...setting.values, [place]: value } }
          : setting,
      ),
    );
  return <ConfigMatrix places={places} settings={settings} onChange={save} className="w-full" />;
}
