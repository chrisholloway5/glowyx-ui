import { DurationField, Field, FieldError, FieldLabel, formatDuration } from "glowyx-ui";
import { PlayIcon } from "lucide-react";

const video = 765;

export default function DurationFieldVideo() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Start the video at</FieldLabel>
      <DurationField
        name="seconds"
        unit="second"
        units={["minute", "second"]}
        locale="en-US"
        defaultValue={95}
        max={video}
        prefix={<PlayIcon aria-hidden="true" />}
        suffix={`of ${formatDuration(video, { style: "clock" })}`}
      />
      <FieldError />
    </Field>
  );
}
