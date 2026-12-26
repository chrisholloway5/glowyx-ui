import {
  BrowserFrame,
  BrowserFrameScreen,
  Button,
  ScrollBox,
  ScrollStage,
  Sparkline,
} from "glowyx-ui";

const figures = [
  { name: "Guests tonight", value: "42" },
  { name: "Free rooms", value: "6" },
  { name: "Arrivals tomorrow", value: "17" },
];

export default function ScrollStageScreen() {
  return (
    // A page needs no such box: the window is what scrolls there.
    <ScrollBox
      axis="y"
      label="The start page of a hotel's software"
      className="h-120 w-full rounded-lg border border-border bg-background"
    >
      <div className="flex flex-col items-center gap-3 px-6 pt-14 pb-10 text-center">
        <h4 className="text-balance font-semibold text-3xl tracking-tight sm:text-4xl">
          The front desk on one screen
        </h4>
        <p className="max-w-md text-pretty text-muted-foreground">
          Rooms, guests and keys for small hotels.
        </p>
        <Button className="mt-2">Try it for a month</Button>
      </div>
      {/* It can be seen when the page opens, so it begins with the page. */}
      <ScrollStage start="load" amount={0.8} className="mx-auto max-w-2xl px-4 pb-40">
        <BrowserFrame address="desk.example.com/tonight" label="The front desk: 42 guests tonight">
          <BrowserFrameScreen>
            <div className="grid gap-4 bg-card p-5 text-card-foreground">
              <div className="grid grid-cols-3 gap-3">
                {figures.map(({ name, value }) => (
                  <div key={name} className="min-w-0 rounded-lg border border-border p-3">
                    <p className="truncate text-muted-foreground text-xs">{name}</p>
                    <p className="font-semibold text-2xl tabular-nums tracking-tight">{value}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-muted-foreground text-xs">Nights sold, last twelve weeks</p>
                <Sparkline
                  data={[31, 35, 30, 38, 41, 37, 44, 43, 48, 45, 52, 56]}
                  area
                  label="Nights sold in a week, from 31 to 56"
                  className="mt-2 h-28 w-full"
                />
              </div>
            </div>
          </BrowserFrameScreen>
        </BrowserFrame>
      </ScrollStage>
    </ScrollBox>
  );
}
