import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Input,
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
  SettingsRowIcon,
  SettingsRowLabel,
  Switch,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { BellIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { CombinationOf } from "../content/item.ts";
import type settingsList from "../content/items/settings-list.ts";

type Look = CombinationOf<typeof settingsList>;

const often = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
];

const controls = (disabled: boolean): Record<Look["control"], ReactNode> => ({
  switch: <Switch defaultChecked />,
  select: (
    <Select items={often} defaultValue="daily">
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {often.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
  "toggle-group": (
    <ToggleGroup aria-label="Reminders" defaultValue={["daily"]} disabled={disabled}>
      {often.map(({ value, label }) => (
        <Toggle key={value} value={value}>
          {label}
        </Toggle>
      ))}
    </ToggleGroup>
  ),
  // Neither a button nor a toggle group is a control that a Field disables.
  button: (
    <Button variant="outline" disabled={disabled}>
      Change
    </Button>
  ),
  input: <Input defaultValue="ana@example.com" />,
  link: "Daily",
});

export default function SettingsListVariant({ variant, size, control, state }: Look) {
  return (
    <SettingsList variant={variant} size={size} className="w-96 max-w-full">
      <SettingsRow
        href={control === "link" ? "#reminders" : undefined}
        disabled={state === "disabled"}
        invalid={state === "invalid" || undefined}
      >
        <SettingsRowIcon>
          <BellIcon />
        </SettingsRowIcon>
        <SettingsRowLabel>Reminders</SettingsRowLabel>
        <SettingsRowDescription>What is still open.</SettingsRowDescription>
        {state === "invalid" && <FieldError>This can't be saved.</FieldError>}
        <SettingsRowControl>{controls(state === "disabled")[control]}</SettingsRowControl>
        {state === "open" && (
          <SettingsRowDetails open>
            <Field>
              <FieldLabel>Send them to</FieldLabel>
              <Input defaultValue="ana@example.com" />
            </Field>
          </SettingsRowDetails>
        )}
      </SettingsRow>
    </SettingsList>
  );
}
