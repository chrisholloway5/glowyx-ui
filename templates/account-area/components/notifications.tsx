"use client";

import { SettingsNotifications } from "@/components/settings-notifications/settings-notifications";
import { inside } from "@/content/site";
import type { DataOf } from "@/lib/acts";
import { useFormats } from "@/lib/formats";
import { useChange, useSession } from "./session";

export function Notifications({ data }: { data: DataOf<"notifications"> }) {
  const change = useChange();
  const { locale, timeZone } = useFormats();
  const { me } = useSession();
  return (
    <SettingsNotifications
      id="pause"
      locale={locale}
      timeZone={timeZone}
      notifications={data}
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
