import { ModelSettings } from "glowyx-ui";

export default function ModelSettingsExcluded() {
  return (
    <ModelSettings
      layout="grid"
      className="max-w-2xl"
      defaultValue={{ top_p: 0.8 }}
      settings={[
        {
          id: "temperature",
          label: "Temperature",
          type: "range",
          min: 0,
          max: 1,
          step: 0.05,
          default: 1,
          description: "How freely it picks the next word.",
        },
        {
          id: "top_p",
          label: "Top P",
          type: "range",
          min: 0,
          max: 1,
          step: 0.05,
          default: 1,
          excludes: "temperature",
          description: "From how many of the likely words it picks. Set this or the temperature.",
        },
      ]}
    />
  );
}
