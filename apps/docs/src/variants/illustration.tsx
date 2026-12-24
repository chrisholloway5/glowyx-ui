import { Illustration } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type illustration from "../content/items/illustration.ts";

export default function IllustrationVariant(props: CombinationOf<typeof illustration>) {
  return (
    <Illustration {...props}>
      <rect x="38" y="26" width="124" height="94" rx="10" fill="var(--glowyx-art-surface)" />
      <path d="M38 46h124" />
      <path data-detail="" d="M50 36h.01M58 36h.01M66 36h.01" strokeWidth="4" />
      <rect x="54" y="62" width="40" height="42" rx="5" fill="var(--glowyx-art-soft)" />
      <path d="M108 68h38M108 82h38M108 96h22" />
      <circle cx="158" cy="116" r="16" fill="var(--glowyx-art-accent)" stroke="none" />
      <path d="m151 116.5 4.5 4.5 9.5-9.5" stroke="var(--glowyx-art-surface)" />
    </Illustration>
  );
}
