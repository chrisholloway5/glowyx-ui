import { InheritedSetting } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/inherited-setting.ts";

export default function InheritedSettingVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <div className="w-80 max-w-full">
      <InheritedSetting
        size={size}
        above={{ value: 30, from: "Company" }}
        format={(days) => `${days} days`}
      >
        {() => null}
      </InheritedSetting>
    </div>
  );
}
