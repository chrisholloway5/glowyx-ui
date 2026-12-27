"use client";

import { InheritedSetting, NumberField } from "glowyx-ui";

export default function InheritedSettingChain() {
  return (
    <InheritedSetting
      above={{
        value: 14,
        from: "Region",
        chain: [
          { from: "Company", value: 30 },
          { from: "Region", value: 14 },
          { from: "Shop", value: null },
        ],
      }}
      format={(days) => `${days} days`}
      name="return-days"
    >
      {({ value, onValueChange, disabled }) => (
        <NumberField
          aria-label="Days to send goods back"
          value={value}
          min={14}
          disabled={disabled}
          onValueChange={(next) => onValueChange(next ?? 14)}
        />
      )}
    </InheritedSetting>
  );
}
