"use client";

import { inside } from "@/content/site";
import type { DataOf } from "@/lib/acts";
import { useFormats } from "@/lib/formats";
import { Panels } from "./panels";
import { useAnswer, useChange, useSession } from "./session";
import { SettingsNotifications } from "./settings-notifications/settings-notifications";

export function Notifications() {
  const answer = useAnswer("notifications");
  return <Panels answer={answer}>{(data) => <Forms notifications={data} />}</Panels>;
}

function Forms({ notifications }: { notifications: DataOf<"notifications"> }) {
  const change = useChange();
  const { locale, timeZone } = useFormats();
  const { me } = useSession();
  return (
    <SettingsNotifications
      locale={locale}
      timeZone={timeZone}
      notifications={notifications}
      address={me?.email ?? ""}
      addressHref={`${inside.profile.href}#email`}
      // Notes from a browser need a service of their own. See README.md.
      hasBrowser={false}
      actions={{
        saveTicks: (ticks) => change("saveTicks", { ticks }),
        pause: (id) => change("pause", { id }),
        goOn: () => change("endPause", null),
        saveTimes: (times) => change("saveTimes", times),
      }}
    />
  );
}
