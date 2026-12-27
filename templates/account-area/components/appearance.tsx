"use client";

import { look as siteLook } from "@/content/look";
import { useLook } from "@/lib/look";
import { Panels } from "./panels";
import { useAnswer, useChange } from "./session";
import { SettingsAppearance } from "./settings-appearance/settings-appearance";

/** Each choice counts at once, here and in every tab. Then it goes into the account, for the other devices. */
export function Appearance() {
  const answer = useAnswer("appearance");
  return <Panels answer={answer}>{(kept) => <Forms isEverywhere={kept !== null} />}</Panels>;
}

function Forms({ isEverywhere }: { isEverywhere: boolean }) {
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
