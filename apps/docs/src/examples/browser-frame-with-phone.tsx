import { BrowserFrame, BrowserFrameScreen, DeviceFrame, DeviceFrameScreen } from "glowyx-ui";

const plants = [
  { name: "Fern", water: "Today" },
  { name: "Fig tree", water: "Tomorrow" },
  { name: "Aloe", water: "In 9 days" },
];

/** The same page in both: container queries lay it out for the width it has. */
function Plants() {
  return (
    <div className="flex h-full flex-col gap-6 p-7 pt-16 @3xl:p-14">
      <p className="font-semibold text-4xl @3xl:text-5xl">Water me</p>
      <div className="grid flex-1 @3xl:grid-cols-3 gap-5">
        {plants.map(({ name, water }) => (
          <div
            key={name}
            className="flex flex-col justify-between rounded-3xl bg-muted p-6 @3xl:p-8"
          >
            <span className="font-medium text-2xl @3xl:text-3xl">{name}</span>
            <span className="text-muted-foreground text-xl @3xl:text-2xl">{water}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BrowserFrameWithPhone() {
  return (
    <div
      role="img"
      aria-label="An app for watering plants, in a browser and on a phone"
      className="relative w-full max-w-2xl pe-[8%] pb-[8%]"
    >
      {/* Without labels of their own: the two are one picture. */}
      <BrowserFrame address="plants.example/today">
        <BrowserFrameScreen screenWidth={960} ratio={16 / 9}>
          <Plants />
        </BrowserFrameScreen>
      </BrowserFrame>
      <DeviceFrame size="fill" className="absolute end-0 bottom-0 w-[24%]">
        <DeviceFrameScreen screenWidth={390}>
          <Plants />
        </DeviceFrameScreen>
      </DeviceFrame>
    </div>
  );
}
