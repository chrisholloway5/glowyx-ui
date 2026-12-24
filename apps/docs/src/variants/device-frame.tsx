import { DeviceFrame, DeviceFrameScreen } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type deviceFrame from "../content/items/device-frame.ts";

export default function DeviceFrameVariant({
  device,
  orientation,
  finish,
  size,
}: CombinationOf<typeof deviceFrame>) {
  const frame = (
    <DeviceFrame
      device={device}
      orientation={orientation}
      finish={finish}
      size={size}
      statusBar={device === "phone" || device === "tablet"}
    >
      <DeviceFrameScreen>
        <div className="flex size-full items-center justify-center">
          <span className="size-1/4 max-h-1/4 rounded-lg bg-primary forced-colors:bg-[CanvasText]" />
        </div>
      </DeviceFrameScreen>
    </DeviceFrame>
  );
  return size === "fill" ? <div className="w-52 max-w-full">{frame}</div> : frame;
}
