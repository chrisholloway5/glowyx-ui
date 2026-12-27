"use client";

import { look as siteLook } from "@/content/look";
import type { DataOf } from "@/lib/acts";
import { useLook } from "@/lib/look";
import { useChange } from "./session";
import { SettingsAppearance } from "./settings-appearance/settings-appearance";

/** Each choice counts at once, here and in every tab. Then it goes into the account, for the other devices. */
export function Appearance({ data }: { data: DataOf<"appearance"> }) {
  const isEverywhere = data !== null;
  const change = useChange();
  const { look, put } = useLook(siteLook.brand);
  return (
    <SettingsAppearance
      appearance={look}
      isEverywhere={isEverywhere}
      onChange={(next, where) => {
        put(next);
        const saved = where.isEverywhere && !isEverywhere ? next : where.change;
        return change("saveAppearance", { change: saved, isEverywhere: where.isEverywhere });
      }}
    />
  );
}
