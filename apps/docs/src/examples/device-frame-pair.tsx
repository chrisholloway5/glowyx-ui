import { DeviceFrame, DeviceFrameScreen } from "glowyx-ui";

const days = [
  { day: "Mon", hours: 6 },
  { day: "Tue", hours: 8 },
  { day: "Wed", hours: 5 },
  { day: "Thu", hours: 9 },
  { day: "Fri", hours: 7 },
];

/** The same page in both: container queries give it two columns where there is room. */
function Week() {
  return (
    <div className="flex h-full flex-col gap-6 p-7 @3xl:p-14">
      <p className="font-semibold text-3xl @3xl:text-5xl">This week</p>
      <div className="grid flex-1 @3xl:grid-cols-[2fr_1fr] gap-6">
        <div className="flex min-h-72 items-end gap-3 rounded-3xl bg-muted p-6 @3xl:gap-8 @3xl:p-10">
          {days.map(({ day, hours }) => (
            <div key={day} className="flex h-full flex-1 flex-col justify-end gap-3 text-center">
              <div
                className="rounded-xl bg-primary forced-colors:bg-[CanvasText]"
                style={{ height: `${hours * 10}%` }}
              />
              <span className="text-muted-foreground @3xl:text-2xl">{day}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col justify-center gap-2 rounded-3xl bg-primary p-7 text-primary-foreground">
          <p className="font-semibold text-5xl @3xl:text-7xl">35 h</p>
          <p className="text-xl @3xl:text-3xl">worked, 5 to go</p>
        </div>
      </div>
    </div>
  );
}

export default function DeviceFramePair() {
  return (
    <div
      role="img"
      aria-label="A time sheet on a laptop and on a phone"
      className="relative w-full max-w-2xl pe-[8%] pb-[7%]"
    >
      {/* Without labels of their own: the two are one picture. */}
      <DeviceFrame device="laptop" size="fill" glow>
        <DeviceFrameScreen screenWidth={1280}>
          <Week />
        </DeviceFrameScreen>
      </DeviceFrame>
      <DeviceFrame size="fill" statusBar className="absolute end-0 bottom-0 w-[23%]">
        <DeviceFrameScreen screenWidth={390}>
          <Week />
        </DeviceFrameScreen>
      </DeviceFrame>
    </div>
  );
}
