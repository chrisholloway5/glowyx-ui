import { HoverReveal, HoverRevealContent, HoverRevealMedia, SeededArt } from "glowyx-ui";

const prints = [
  { title: "Low tide", kind: "bands", made: "Two colours on grey paper, 40 × 30 cm." },
  { title: "Allotments", kind: "quilt", made: "Five colours, cut from one block, 40 × 30 cm." },
  {
    title: "Fell walk",
    kind: "hills",
    made: "Three colours and a second pass of blue, 40 × 30 cm.",
  },
  {
    title: "Well water",
    kind: "rings",
    made: "One colour, thinned a little more each time, 40 × 30 cm.",
  },
] as const;

export default function HoverRevealPointer() {
  return (
    <ul className="grid w-full max-w-xl gap-3 sm:grid-cols-2">
      {prints.map(({ title, kind, made }) => (
        <li key={title}>
          <HoverReveal from="pointer" cover="full" touch="tap" label={`About ${title}`}>
            <HoverRevealMedia>
              <SeededArt seed={title} variant={kind} />
            </HoverRevealMedia>
            <HoverRevealContent>
              <p className="mb-1 font-medium text-base">{title}</p>
              <p className="text-muted-foreground">{made}</p>
            </HoverRevealContent>
          </HoverReveal>
        </li>
      ))}
    </ul>
  );
}
