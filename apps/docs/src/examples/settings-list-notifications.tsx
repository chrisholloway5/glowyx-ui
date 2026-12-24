import {
  SettingsGroup,
  SettingsList,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowLabel,
  Switch,
} from "glowyx-ui";

export default function SettingsListNotifications() {
  return (
    <SettingsList className="max-w-xl">
      <SettingsGroup title="Email" description="We send to ana@example.com." headingLevel={4}>
        <SettingsRow name="comments">
          <SettingsRowLabel>Comments</SettingsRowLabel>
          <SettingsRowDescription>
            When somebody answers you or mentions you.
          </SettingsRowDescription>
          <SettingsRowControl>
            <Switch defaultChecked />
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow name="summary">
          <SettingsRowLabel>Weekly summary</SettingsRowLabel>
          <SettingsRowDescription>Every Monday, what your team finished.</SettingsRowDescription>
          <SettingsRowControl>
            <Switch />
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow name="security">
          <SettingsRowLabel>New sign-ins</SettingsRowLabel>
          <SettingsRowDescription>
            When your account is used in a browser we haven't seen before.
          </SettingsRowDescription>
          <SettingsRowControl>
            <Switch defaultChecked />
          </SettingsRowControl>
        </SettingsRow>
      </SettingsGroup>
    </SettingsList>
  );
}
