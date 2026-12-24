import { Sidenote, SidenoteArea } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sidenote from "../content/items/sidenote.ts";

type Props = CombinationOf<typeof sidenote>;

function Text({ side, mark, narrow }: Props) {
  return (
    <SidenoteArea side={side} className="space-y-4 leading-7">
      <p>
        The gate closes at high water.
        <Sidenote mark={mark} narrow={narrow}>
          About twice a day.
        </Sidenote>{" "}
        Whoever is late waits by the red buoy.
      </p>
      <p>
        The gate is oak, and it is old.
        <Sidenote mark={mark} narrow={narrow}>
          It came from the canal.
        </Sidenote>{" "}
        Two people can close it by hand.
      </p>
    </SidenoteArea>
  );
}

/** Once on a wide page, drawn at half its size, and once on a phone. */
export default function SidenoteVariant(props: Props) {
  return (
    <div className="flex max-w-full flex-wrap items-start gap-6">
      <div className="w-250 max-w-full rounded-lg border border-border p-4 [zoom:0.5]">
        <Text {...props} />
      </div>
      <div className="w-52 max-w-full">
        <Text {...props} />
      </div>
    </div>
  );
}
