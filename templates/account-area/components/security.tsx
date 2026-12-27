"use client";

import { SettingsPassword } from "@/components/settings-password/settings-password";
import { SettingsSecurity } from "@/components/settings-security/settings-security";
import { SettingsSessions } from "@/components/settings-sessions/settings-sessions";
import { passwordLength } from "@/content/site";
import type { DataOf } from "@/lib/acts";
import { ask } from "@/lib/ask";
import { useFormats } from "@/lib/formats";
import { useChange, useSession } from "./session";

export function Security({ data }: { data: DataOf<"security"> }) {
  const { protection, events, sessions, passwordChangedAt } = data;
  const change = useChange();
  const { locale, timeZone } = useFormats();
  const { me } = useSession();
  const email = me?.email ?? "";
  return (
    <>
      <SettingsSecurity
        locale={locale}
        timeZone={timeZone}
        protection={protection}
        events={events}
        onThatWasMe={(id) => change("thatWasMe", { id }, { action: "say that it was you" })}
        onSignOutOthers={({ oddEvent }) => change("endOtherSessions", { oddEvent })}
      />
      <SettingsPassword
        locale={locale}
        timeZone={timeZone}
        account={email}
        hasPassword={protection.password !== null}
        changedAt={passwordChangedAt}
        devices={protection.devices - 1}
        minLength={passwordLength}
        onSave={(values) => change("changePassword", values)}
        onForgot={() => ask("askNewPassword", { email })}
      />
      <SettingsSessions
        locale={locale}
        timeZone={timeZone}
        sessions={sessions}
        onSignOut={(id) => change("endSession", { id })}
        onSignOutOthers={() => change("endOtherSessions", { oddEvent: null })}
      />
    </>
  );
}
