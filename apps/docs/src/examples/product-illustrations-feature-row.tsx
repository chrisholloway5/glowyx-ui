import { AutomationIllustration, InsightsIllustration, TeamworkIllustration } from "glowyx-ui";

const features = [
  {
    Picture: TeamworkIllustration,
    title: "Plan together",
    text: "Everybody sees the same board, and nobody has to ask who does what.",
  },
  {
    Picture: AutomationIllustration,
    title: "Hand over the routine",
    text: "A rule moves a task on, tells the next person and sets the date.",
  },
  {
    Picture: InsightsIllustration,
    title: "See where time goes",
    text: "One page shows what is late, what is blocked and what went well.",
  },
];

export default function ProductIllustrationsFeatureRow() {
  return (
    <ul className="grid w-full max-w-4xl grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-8">
      {features.map(({ Picture, title, text }) => (
        <li key={title} className="flex flex-col items-center gap-1 text-center">
          <Picture className="mb-3" />
          <h3 className="font-semibold">{title}</h3>
          <p className="max-w-xs text-pretty text-muted-foreground text-sm">{text}</p>
        </li>
      ))}
    </ul>
  );
}
