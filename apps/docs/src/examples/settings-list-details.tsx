"use client";

import {
  Field,
  FieldLabel,
  FormGrid,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SettingsList,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowDetails,
  SettingsRowLabel,
  Switch,
} from "glowyx-ui";
import { useState } from "react";

const hours = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);

export default function SettingsListDetails() {
  const [quiet, setQuiet] = useState(true);
  // Closed details aren't in the page, so what they hold lives out here.
  const [from, setFrom] = useState<string | null>("22:00");
  const [to, setTo] = useState<string | null>("07:00");

  const hourSelect = (value: string | null, onValueChange: (value: string | null) => void) => (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {hours.map((hour) => (
          <SelectItem key={hour} value={hour}>
            {hour}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <SettingsList className="max-w-xl">
      <SettingsRow name="quiet">
        <SettingsRowLabel>Quiet hours</SettingsRowLabel>
        <SettingsRowDescription>Hold back every notification overnight.</SettingsRowDescription>
        <SettingsRowControl>
          <Switch checked={quiet} onCheckedChange={setQuiet} />
        </SettingsRowControl>
        <SettingsRowDetails open={quiet}>
          <FormGrid minField="7rem">
            <Field name="from">
              <FieldLabel>From</FieldLabel>
              {hourSelect(from, setFrom)}
            </Field>
            <Field name="to">
              <FieldLabel>To</FieldLabel>
              {hourSelect(to, setTo)}
            </Field>
          </FormGrid>
        </SettingsRowDetails>
      </SettingsRow>
      <SettingsRow name="sounds">
        <SettingsRowLabel>Sounds</SettingsRowLabel>
        <SettingsRowControl>
          <Switch defaultChecked />
        </SettingsRowControl>
      </SettingsRow>
    </SettingsList>
  );
}
