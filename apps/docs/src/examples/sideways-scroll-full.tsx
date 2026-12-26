import { SamplePicture, ScrollBox, SidewaysScroll, SidewaysScrollItem } from "glowyx-ui";

const rooms = [
  { scene: "harbour", name: "The harbour room", text: "You hear the masts at night. From €140." },
  { scene: "hills", name: "The hill room", text: "The sun gets up later here. From €120." },
  {
    scene: "street",
    name: "The street room",
    text: "Above the bakery, which opens at six. From €95.",
  },
] as const;

export default function SidewaysScrollFull() {
  return (
    <ScrollBox
      axis="y"
      label="Three rooms of a hotel"
      className="h-[34rem] w-full rounded-lg border border-border [--glowyx-sticky-top:0px]"
    >
      <SidewaysScroll
        label="Rooms"
        minWidth={560}
        gap={0}
        progress={false}
        className="[--glowyx-sideways-scroll-bleed:0px]"
      >
        {rooms.map(({ scene, name, text }) => (
          <SidewaysScrollItem key={name} fill className="relative h-[33.75rem]">
            <SamplePicture scene={scene} label="" className="absolute inset-0 size-full" />
            <div className="absolute inset-x-6 bottom-6 max-w-xs rounded-xl bg-card p-6 text-card-foreground shadow-lg">
              <h3 className="font-semibold text-xl tracking-tight">{name}</h3>
              <p className="mt-1 text-muted-foreground">{text}</p>
            </div>
          </SidewaysScrollItem>
        ))}
      </SidewaysScroll>
      <p className="px-6 py-16 text-muted-foreground">Breakfast is downstairs, until eleven.</p>
    </ScrollBox>
  );
}
