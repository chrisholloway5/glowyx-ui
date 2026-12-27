import { IconText } from "glowyx-ui";
import { ClockIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type iconText from "../content/items/icon-text.ts";

export default function IconTextVariant(props: CombinationOf<typeof iconText>) {
  return (
    <div className="w-36 max-w-full text-sm">
      {/* A size of its own, so that iconSize="own" is one. */}
      <IconText icon={<ClockIcon size={28} />} {...props}>
        Open until six, on Fridays until ten
      </IconText>
    </div>
  );
}
