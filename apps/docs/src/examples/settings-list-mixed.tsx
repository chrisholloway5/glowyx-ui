import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SettingsGroup,
  SettingsList,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowIcon,
  SettingsRowLabel,
  Slider,
  Switch,
} from "glowyx-ui";
import { ALargeSmallIcon, LanguagesIcon, SunMoonIcon } from "lucide-react";

const languages = [
  { value: "en", label: "English" },
  { value: "de", label: "Deutsch" },
  { value: "pt", label: "Português" },
];

export default function SettingsListMixed() {
  return (
    <SettingsList className="max-w-xl">
      <SettingsGroup title="Display" headingLevel={4}>
        <SettingsRow name="language">
          <SettingsRowIcon>
            <LanguagesIcon />
          </SettingsRowIcon>
          <SettingsRowLabel>Language</SettingsRowLabel>
          <SettingsRowControl>
            <Select items={languages} defaultValue="en">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {languages.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow name="dark">
          <SettingsRowIcon>
            <SunMoonIcon />
          </SettingsRowIcon>
          <SettingsRowLabel>Dark after sunset</SettingsRowLabel>
          <SettingsRowDescription>Light again in the morning.</SettingsRowDescription>
          <SettingsRowControl>
            <Switch />
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow name="text">
          <SettingsRowIcon>
            <ALargeSmallIcon />
          </SettingsRowIcon>
          <SettingsRowLabel>Text size</SettingsRowLabel>
          <SettingsRowControl>
            <Slider defaultValue={16} min={12} max={24} />
          </SettingsRowControl>
        </SettingsRow>
      </SettingsGroup>
    </SettingsList>
  );
}
