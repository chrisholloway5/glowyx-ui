"use client";

import { Button, InheritedSetting, NumberField } from "glowyx-ui";
import { useState } from "react";

export default function InheritedSettingReset() {
  const [company, setCompany] = useState(30);
  return (
    <div className="flex w-full flex-col items-start gap-4">
      <InheritedSetting
        above={{ value: company, from: "Company" }}
        defaultValue={{ own: true, value: 7 }}
        format={(days) => `${days} days`}
      >
        {({ value, onValueChange }) => (
          <NumberField
            aria-label="Days to keep drafts"
            value={value}
            onValueChange={(next) => onValueChange(next ?? 0)}
          />
        )}
      </InheritedSetting>
      <InheritedSetting
        above={{ value: company, from: "Company" }}
        format={(days) => `${days} days`}
        locked="Set by the company for all"
      >
        {() => null}
      </InheritedSetting>
      <Button variant="outline" onClick={() => setCompany(company + 30)}>
        Change the company's value
      </Button>
    </div>
  );
}
