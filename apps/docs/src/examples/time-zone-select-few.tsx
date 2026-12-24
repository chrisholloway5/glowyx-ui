"use client";

import { Field, FieldLabel, TimeZoneSelect } from "glowyx-ui";

const regions: Record<string, string[]> = {
  "Europe/Dublin": ["eu-west"],
  "Europe/Berlin": ["eu-central"],
  "America/New_York": ["us-east"],
  "Asia/Singapore": ["ap-southeast"],
};

export default function TimeZoneSelectFew() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Run the backup by the clock of</FieldLabel>
      <TimeZoneSelect
        zones={Object.keys(regions)}
        getSearchTerms={(zone) => regions[zone] ?? []}
        rows="one-line"
        placeholder="City or region, such as eu-west"
      />
    </Field>
  );
}
