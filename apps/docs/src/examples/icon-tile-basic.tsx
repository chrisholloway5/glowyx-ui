import { IconTile } from "glowyx-ui";
import { Rocket } from "lucide-react";

export default function IconTileBasic() {
  return (
    <div className="flex flex-wrap gap-4">
      {(["soft", "solid", "outline", "glow"] as const).map((variant) => (
        <IconTile key={variant} variant={variant} size="lg">
          <Rocket />
        </IconTile>
      ))}
    </div>
  );
}
