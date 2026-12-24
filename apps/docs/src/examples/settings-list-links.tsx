import {
  SettingsList,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowIcon,
  SettingsRowLabel,
} from "glowyx-ui";
import { CreditCardIcon, KeyRoundIcon, UsersIcon } from "lucide-react";

export default function SettingsListLinks() {
  return (
    <SettingsList className="max-w-xl">
      <SettingsRow href="#members">
        <SettingsRowIcon>
          <UsersIcon />
        </SettingsRowIcon>
        <SettingsRowLabel>Members</SettingsRowLabel>
        <SettingsRowDescription>Who can see and change this project</SettingsRowDescription>
        <SettingsRowControl>12</SettingsRowControl>
      </SettingsRow>
      <SettingsRow href="#plan">
        <SettingsRowIcon>
          <CreditCardIcon />
        </SettingsRowIcon>
        <SettingsRowLabel>Plan and invoices</SettingsRowLabel>
        <SettingsRowControl>Team</SettingsRowControl>
      </SettingsRow>
      <SettingsRow href="#password">
        <SettingsRowIcon>
          <KeyRoundIcon />
        </SettingsRowIcon>
        <SettingsRowLabel>Password</SettingsRowLabel>
        <SettingsRowDescription>Last changed in March</SettingsRowDescription>
      </SettingsRow>
    </SettingsList>
  );
}
