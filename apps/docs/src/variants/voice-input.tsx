import { VoiceInput, VoiceInputBar, VoiceInputButton } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type voiceInput from "../content/items/voice-input.ts";

const nothing = () => {};

export default function VoiceInputVariant({
  variant,
  size,
  state,
}: CombinationOf<typeof voiceInput>) {
  const live = state === "recording" || state === "paused";
  return (
    <div className="flex w-72 max-w-full flex-col gap-2">
      <VoiceInput
        state={state}
        error="no-device"
        // A pause stands still, and so does its time.
        startedAt={live ? 0 : null}
        pausedAt={live ? 7000 : null}
        transcript={state === "recording" ? "Water the plants" : ""}
        interim={state === "recording" ? "on Fri" : ""}
        onStart={nothing}
        onStop={nothing}
        onCancel={nothing}
        onPause={nothing}
        onResume={nothing}
      >
        <VoiceInputBar />
        <div>
          <VoiceInputButton variant={variant} size={size} />
        </div>
      </VoiceInput>
    </div>
  );
}
