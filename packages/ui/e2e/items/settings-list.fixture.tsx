// Rows with a switch, a field, details and a link: settings-list.spec.ts measures and presses them.
import {
  Field,
  FieldLabel,
  Input,
  SettingsList,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowDetails,
  SettingsRowLabel,
  Switch,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [quiet, setQuiet] = useState(false);
  const [opened, setOpened] = useState(0);
  return (
    <main>
      <SettingsList>
        <SettingsRow hidden>
          <SettingsRowLabel>Hidden</SettingsRowLabel>
        </SettingsRow>
        <SettingsRow>
          <SettingsRowLabel>Quiet hours</SettingsRowLabel>
          <SettingsRowDescription>Hold back every notification.</SettingsRowDescription>
          <SettingsRowControl>
            <Switch checked={quiet} onCheckedChange={setQuiet} />
          </SettingsRowControl>
          <SettingsRowDetails open={quiet}>
            <Field>
              <FieldLabel>From</FieldLabel>
              <Input />
            </Field>
          </SettingsRowDetails>
        </SettingsRow>
        <SettingsRow>
          <SettingsRowLabel>Address</SettingsRowLabel>
          <SettingsRowControl>
            <Input />
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow onClick={() => setOpened(opened + 1)}>
          <SettingsRowLabel>Members</SettingsRowLabel>
          <SettingsRowControl>12</SettingsRowControl>
        </SettingsRow>
      </SettingsList>
      <output>{opened}</output>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
