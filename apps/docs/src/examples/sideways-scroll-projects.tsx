import { Link, SamplePicture, ScrollBox, SidewaysScroll, SidewaysScrollItem } from "glowyx-ui";

const projects = [
  { scene: "harbour", name: "The old fish hall", text: "A market below, twelve flats above." },
  {
    scene: "street",
    name: "Lamp Street",
    text: "Forty shops kept their signs and lost their cars.",
  },
  { scene: "hills", name: "Hut on the north side", text: "Carried up in nine days by two mules." },
  { scene: "table", name: "Long Table", text: "A canteen for a school that had none." },
  {
    scene: "facade",
    name: "The bank that reads",
    text: "The vault is now the children's library.",
  },
  { scene: "workshop", name: "Ferry house", text: "It floats, so it is never late for the tide." },
] as const;

export default function SidewaysScrollProjects() {
  return (
    <ScrollBox
      axis="y"
      label="Six projects"
      className="h-[36rem] w-full rounded-lg border border-border [--glowyx-sticky-top:0px]"
    >
      <p className="px-6 pt-10 pb-24 text-muted-foreground">Scroll down in this box.</p>
      <SidewaysScroll
        label="Projects"
        minWidth={560}
        className="px-6 [--glowyx-sideways-scroll-bleed:1.5rem]"
        header={<h3 className="font-semibold text-3xl tracking-tight">What we have built</h3>}
      >
        {projects.map(({ scene, name, text }) => (
          <SidewaysScrollItem key={name} className="w-80 max-w-[80cqi]">
            <div className="h-56 overflow-clip rounded-xl border border-border">
              <SamplePicture scene={scene} label="" className="size-full" />
            </div>
            <h4 className="mt-4 font-medium text-lg">{name}</h4>
            <p className="text-muted-foreground">{text}</p>
          </SidewaysScrollItem>
        ))}
      </SidewaysScroll>
      <p className="px-6 pt-24 pb-10">
        <Link href="#all-projects">All 48 projects</Link>
      </p>
    </ScrollBox>
  );
}
