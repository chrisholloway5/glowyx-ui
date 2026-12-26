import { Aurora, MediaText } from "glowyx-ui";
import type { CSSProperties } from "react";
import type { CombinationOf } from "../content/item.ts";
import type mediaText from "../content/items/media-text.ts";

const stripes = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160"><path fill="#2b55e6" d="M0 0h240v160H0z"/><path stroke="#d9482f" stroke-width="14" d="M-40 60 60-40M-40 120 120-40M-40 180 180-40M0 200 240-40M60 200 300-40M120 200 300 20M180 200 300 80"/></svg>',
)}`;
const light = <Aurora blur={20} style={{ "--glowyx-aurora-strength": 0.8 } as CSSProperties} />;

export default function MediaTextVariant({
  source,
  panel,
  motion,
}: CombinationOf<typeof mediaText>) {
  const text = (
    <MediaText
      {...(source === "image" ? { image: stripes } : { media: light })}
      panel={panel}
      motion={motion}
      className="font-black text-5xl leading-none tracking-tight"
    >
      Glow
    </MediaText>
  );
  return panel === "card" ? (
    <div className="rounded-lg border bg-card px-5 py-3 text-card-foreground">{text}</div>
  ) : (
    text
  );
}
