import { Texture } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type texture from "../content/items/texture.ts";

export default function TextureVariant({
  variant,
  strength,
  scale,
}: CombinationOf<typeof texture>) {
  return (
    <div className="relative isolate h-32 w-48 rounded-lg border border-border bg-[#b9a98a]">
      <Texture variant={variant} strength={strength} scale={scale} />
    </div>
  );
}
