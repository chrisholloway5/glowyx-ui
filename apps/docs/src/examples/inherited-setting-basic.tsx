"use client";

import { InheritedSetting, Switch } from "glowyx-ui";

export default function InheritedSettingBasic() {
  return (
    <InheritedSetting
      above={{ value: true, from: "Company" }}
      format={(value) => (value ? "on" : "off")}
    >
      {({ value, onValueChange, disabled }) => (
        <Switch
          aria-label="Weekly summary"
          checked={value}
          disabled={disabled}
          onCheckedChange={onValueChange}
        />
      )}
    </InheritedSetting>
  );
}
