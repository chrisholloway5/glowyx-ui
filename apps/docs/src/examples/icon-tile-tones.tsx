import { IconTile } from "glowyx-ui";
import { CircleCheck, CircleX, Folder, Info, Sparkles, TriangleAlert } from "lucide-react";

const tones = [
  { tone: "default", word: "Draft", Icon: Folder },
  { tone: "brand", word: "New", Icon: Sparkles },
  { tone: "info", word: "Note", Icon: Info },
  { tone: "success", word: "Done", Icon: CircleCheck },
  { tone: "warning", word: "Late", Icon: TriangleAlert },
  { tone: "error", word: "Failed", Icon: CircleX },
] as const;

export default function IconTileTones() {
  return (
    <ul className="flex flex-col gap-3">
      {tones.map(({ tone, word, Icon }) => (
        <li key={tone} className="flex flex-wrap items-center gap-3 text-sm">
          {(["soft", "solid", "outline", "glow"] as const).map((variant) => (
            <IconTile key={variant} variant={variant} tone={tone}>
              <Icon />
            </IconTile>
          ))}
          {word}
        </li>
      ))}
    </ul>
  );
}
