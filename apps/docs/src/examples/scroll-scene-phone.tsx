import {
  DeviceFrame,
  DeviceFrameScreen,
  ScrollBox,
  ScrollScene,
  ScrollSceneStage,
} from "glowyx-ui";

const tides = [
  { name: "Low", time: "05:12", height: "0.9 m" },
  { name: "High", time: "11:26", height: "3.5 m" },
  { name: "Low", time: "17:41", height: "0.8 m" },
  { name: "High", time: "23:50", height: "3.3 m" },
];

export default function ScrollScenePhone() {
  return (
    <ScrollBox
      axis="y"
      label="The tide app"
      className="h-120 w-full rounded-lg border border-border bg-card text-card-foreground [--glowyx-sticky-top:0px]"
    >
      <p className="px-6 py-10 text-center text-muted-foreground">Scroll down in this box.</p>
      <ScrollScene length={1.5} aria-label="The app on a phone">
        <ScrollSceneStage className="items-center perspective-distant">
          <div className="transform-[rotateY(calc((1-var(--scene))*-65deg))_scale(calc(0.8+var(--scene)*0.2))]">
            <DeviceFrame size="sm" glow label="Today's tides on a phone: high at 11:26 and 23:50">
              <DeviceFrameScreen>
                <div className="flex size-full flex-col gap-4 bg-background px-5 pt-16 text-foreground text-sm">
                  <p className="font-semibold text-2xl tracking-tight">Tides today</p>
                  {tides.map(({ name, time, height }) => (
                    <p
                      key={time}
                      className="flex justify-between gap-2 whitespace-nowrap border-border border-b pb-3"
                    >
                      <span className="font-medium">{name}</span>
                      <span className="text-muted-foreground tabular-nums">{time}</span>
                      <span className="tabular-nums">{height}</span>
                    </p>
                  ))}
                </div>
              </DeviceFrameScreen>
            </DeviceFrame>
          </div>
        </ScrollSceneStage>
      </ScrollScene>
      <p className="px-6 py-16 text-center text-muted-foreground">
        For every harbour on the west coast, without a signal too.
      </p>
    </ScrollBox>
  );
}
