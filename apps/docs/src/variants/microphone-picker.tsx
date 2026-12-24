import { type AudioDevice, MicrophonePicker, type UseAudioDevicesReturn } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type microphonePicker from "../content/items/microphone-picker.ts";

const base = { pending: false, request: async () => false };
const names = { input: "Built-in Microphone", output: "Built-in Speakers" };

/** What the browser answers in each state. */
const answers = {
  "not asked": { ...base, devices: [], permission: "prompt", error: null },
  denied: { ...base, devices: [], permission: "denied", error: "denied" },
  "no device": { ...base, devices: [], permission: "unknown", error: "no-device" },
} satisfies Record<string, UseAudioDevicesReturn>;

const ready = (device: AudioDevice): UseAudioDevicesReturn => ({
  ...base,
  devices: [device],
  permission: "granted",
  error: null,
});

export default function MicrophonePickerVariant({
  state,
  kind,
  ...props
}: CombinationOf<typeof microphonePicker>) {
  return (
    <div className="w-60 max-w-full">
      <MicrophonePicker
        {...props}
        kind={kind}
        audioDevices={
          state === "ready"
            ? ready({ id: "", label: names[kind], isDefault: true })
            : answers[state]
        }
      />
    </div>
  );
}
