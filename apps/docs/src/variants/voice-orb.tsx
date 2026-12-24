import { VoiceOrb } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type voiceOrb from "../content/items/voice-orb.ts";

export default function VoiceOrbVariant(props: CombinationOf<typeof voiceOrb>) {
  return <VoiceOrb label="Assistant" {...props} />;
}
