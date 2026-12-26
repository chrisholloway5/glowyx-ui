"use client";

import { passwordLength } from "@/content/site";
import type { DataOf } from "@/lib/acts";
import { ask } from "@/lib/ask";
import { Panels } from "./panels";
import { useAnswer, useChange, useSession } from "./session";
import { SettingsPassword } from "./settings-password/settings-password";
import { SettingsSecurity } from "./settings-security/settings-security";
import { SettingsSessions } from "./settings-sessions/settings-sessions";

export function Security() {
  const answer = useAnswer("security");
  return <Panels answer={answer}>{(data) => <Forms {...data} />}</Panels>;
}

function Forms({ protection, events, sessions, passwordChangedAt }: DataOf<"security">) {
  const change = useChange();
  const { me } = useSession();
  const email = me?.email ?? "";
  return (
    <>
      <SettingsSecurity
        protection={protection}
        events={events}
        // Neither passkeys nor other services are connected yet: take these two out once they are.
        managed={null}
        onThatWasMe={(id) => change("thatWasMe", { id }, { action: "say that it was you" })}
        onSignOutOthers={({ oddEvent }) => change("endOtherSessions", { oddEvent })}
      />
      <SettingsPassword
        account={email}
        hasPassword={protection.password !== null}
        changedAt={passwordChangedAt}
        devices={protection.devices - 1}
        minLength={passwordLength}
        onSave={(values) => change("changePassword", values)}
        onForgot={() => ask("askNewPassword", { email })}
      />
      <SettingsSessions
        sessions={sessions}
        onSignOut={(id) => change("endSession", { id })}
        onSignOutOthers={() => change("endOtherSessions", { oddEvent: null })}
      />
    </>
  );
}
