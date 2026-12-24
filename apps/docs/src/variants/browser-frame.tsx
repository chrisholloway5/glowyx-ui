import { BrowserFrame, BrowserFrameScreen } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type browserFrame from "../content/items/browser-frame.ts";

export default function BrowserFrameVariant(props: CombinationOf<typeof browserFrame>) {
  return (
    <BrowserFrame
      {...props}
      address={props.bar === "tabs" ? undefined : "app.example.com/teams/settings"}
      tabs={[{ title: "Settings" }, { title: "Inbox" }]}
      title="Settings"
      className="w-80 max-w-full"
    >
      <BrowserFrameScreen>
        <div className="flex flex-col gap-2 p-4">
          <span className="h-3 w-1/2 rounded-full bg-primary forced-colors:bg-[CanvasText]" />
          <span className="h-2 rounded-full bg-muted forced-colors:bg-[GrayText]" />
          <span className="h-2 w-4/5 rounded-full bg-muted forced-colors:bg-[GrayText]" />
        </div>
      </BrowserFrameScreen>
    </BrowserFrame>
  );
}
