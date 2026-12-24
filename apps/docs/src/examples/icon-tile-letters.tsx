import { IconTile } from "glowyx-ui";

const projects = [
  { name: "Website", sign: "We", tone: "brand", people: "4 people" },
  { name: "Autumn menu", sign: "🍂", tone: "warning", people: "2 people" },
  { name: "Hiring", sign: "Hi", tone: "success", people: "3 people" },
] as const;

export default function IconTileLetters() {
  return (
    <ul className="flex flex-col gap-3 text-sm">
      {projects.map(({ name, sign, tone, people }) => (
        <li key={name} className="flex items-center gap-3">
          <IconTile tone={tone} shape="circle">
            {sign}
          </IconTile>
          <span className="flex flex-col">
            <span className="font-medium">{name}</span>
            <span className="text-muted-foreground">{people}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
