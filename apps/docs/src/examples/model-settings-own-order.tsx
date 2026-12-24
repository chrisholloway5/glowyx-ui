"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  ModelSetting,
  ModelSettings,
  ModelSettingsReset,
} from "glowyx-ui";

export default function ModelSettingsOwnOrder() {
  return (
    <ModelSettings
      className="max-w-sm"
      settings={[
        {
          id: "temperature",
          label: "Temperature",
          type: "range",
          min: 0,
          max: 2,
          step: 0.1,
          default: 1,
        },
        { id: "top_k", label: "Top K", type: "number", min: 1, max: 500 },
        { id: "seed", label: "Seed", type: "number", min: 0 },
      ]}
    >
      <ModelSetting id="temperature" />
      <Collapsible>
        <CollapsibleTrigger className="cursor-pointer rounded-md font-medium text-sm">
          More settings
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="space-y-4 pt-3">
            <ModelSetting id="top_k" />
            <ModelSetting id="seed" />
          </div>
        </CollapsibleContent>
      </Collapsible>
      <ModelSettingsReset variant="secondary">Start again</ModelSettingsReset>
    </ModelSettings>
  );
}
