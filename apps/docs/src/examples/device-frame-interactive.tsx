import { DeviceFrame, DeviceFrameScreen, Label, Switch } from "glowyx-ui";

const settings = [
  { id: "device-frame-sound", name: "Sound", on: true },
  { id: "device-frame-previews", name: "Previews", on: false },
  { id: "device-frame-night", name: "Quiet at night", on: true },
  { id: "device-frame-messages", name: "Messages", on: true },
  { id: "device-frame-calls", name: "Missed calls", on: true },
  { id: "device-frame-calendar", name: "Calendar", on: false },
  { id: "device-frame-news", name: "News", on: false },
];

export default function DeviceFrameInteractive() {
  return (
    <DeviceFrame size="lg" statusBar interactive label="Try the settings">
      {/* No screenWidth here: at full size a switch is easy to press. */}
      <DeviceFrameScreen scroll>
        <div className="flex flex-col gap-6 px-5 py-4">
          <p className="font-semibold text-xl">Notifications</p>
          {settings.map(({ id, name, on }) => (
            <div
              key={id}
              className="flex items-center justify-between gap-4 border-border border-b pb-6 last:border-b-0"
            >
              <Label htmlFor={id}>{name}</Label>
              <Switch id={id} defaultChecked={on} />
            </div>
          ))}
        </div>
      </DeviceFrameScreen>
    </DeviceFrame>
  );
}
