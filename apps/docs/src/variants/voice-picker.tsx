import { VoicePicker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type voicePicker from "../content/items/voice-picker.ts";

const voices = [
  { id: "aria", name: "Aria", lang: "en-GB", description: "Warm", sampleUrl: "/aria.mp3" },
  { id: "bruno", name: "Bruno", lang: "de-DE", description: "Deep", sampleUrl: "/bruno.mp3" },
];

export default function VoicePickerVariant({ state, ...props }: CombinationOf<typeof voicePicker>) {
  return (
    <div className="w-80 max-w-full">
      <VoicePicker
        {...props}
        voices={state === "loading" ? [] : voices}
        loading={state === "loading"}
        disabled={state === "disabled"}
        defaultValue={
          state === "gone" ? "x" : state === "chosen" || state === "disabled" ? "aria" : null
        }
        valueLabel={state === "gone" ? "Oskar" : undefined}
        locale="en"
      />
    </div>
  );
}
