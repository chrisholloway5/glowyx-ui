import {
  Button,
  FieldError,
  Input,
  SettingsList,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowLabel,
  Switch,
} from "glowyx-ui";

export default function SettingsListLocked() {
  return (
    <SettingsList variant="separated" className="max-w-xl">
      <SettingsRow name="address" invalid>
        <SettingsRowLabel>Project address</SettingsRowLabel>
        <SettingsRowDescription>Small letters, numbers and hyphens.</SettingsRowDescription>
        <FieldError>Another project has this address.</FieldError>
        <SettingsRowControl>
          <Input defaultValue="spring" />
        </SettingsRowControl>
      </SettingsRow>
      <SettingsRow name="public" disabled>
        <SettingsRowLabel>Public project</SettingsRowLabel>
        <SettingsRowDescription>
          Only an owner can change this. Ask Ben Okafor or Chloé Martin.
        </SettingsRowDescription>
        <SettingsRowControl>
          <Switch defaultChecked />
        </SettingsRowControl>
      </SettingsRow>
      <SettingsRow>
        <SettingsRowLabel>Your data</SettingsRowLabel>
        <SettingsRowDescription>Everything in this project, as one file.</SettingsRowDescription>
        <SettingsRowControl side="end">
          <Button variant="outline" size="sm">
            Export
          </Button>
        </SettingsRowControl>
      </SettingsRow>
    </SettingsList>
  );
}
