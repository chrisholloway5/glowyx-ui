import { DeviceFrame, DeviceFrameScreen, ScrollBox, ScrollStage } from "glowyx-ui";

const stops = [
  { time: "08:12", name: "Harbour" },
  { time: "08:19", name: "Old mill" },
  { time: "08:31", name: "University" },
  { time: "08:44", name: "Beach" },
];

export default function ScrollStagePhone() {
  return (
    <ScrollBox
      axis="y"
      label="An app for the tram"
      className="h-120 w-full rounded-lg border border-border bg-background"
    >
      <p className="mx-auto max-w-sm px-6 pt-14 pb-12 text-center font-semibold text-2xl tracking-tight">
        Know when to leave the house
      </p>
      <ScrollStage from="low" start="load" className="mx-auto w-fit">
        <DeviceFrame size="sm" label="The next trams on a phone, the first at 08:12">
          <DeviceFrameScreen>
            <div className="flex size-full flex-col gap-4 bg-background px-5 pt-16 text-foreground text-sm">
              <p className="font-semibold text-2xl tracking-tight">Tram 4</p>
              {stops.map(({ time, name }) => (
                <p key={time} className="flex gap-3 border-border border-b pb-3">
                  <span className="tabular-nums">{time}</span>
                  <span className="text-muted-foreground">{name}</span>
                </p>
              ))}
            </div>
          </DeviceFrameScreen>
        </DeviceFrame>
      </ScrollStage>
      <p className="px-6 pt-12 pb-40 text-center text-muted-foreground">
        It works without a connection, too.
      </p>
    </ScrollBox>
  );
}
