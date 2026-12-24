import { ModelMark } from "glowyx-ui";

const tones = [
  "neutral",
  "primary",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
] as const;

export function Tones() {
  return (
    <div data-glowyx-model-mark="" style={{ display: "grid", gap: 8, padding: 8 }}>
      {tones.map((tone) => (
        <div key={tone} style={{ display: "flex", gap: 8 }}>
          {["Nova 3", "Atlas", "Mammoth Wide", "Harbour", "Quill 8", "Tern"].map((name) => (
            <ModelMark key={name} name={name} tone={tone} size="lg" pattern />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Letters() {
  return (
    <div data-glowyx-model-mark="">
      {(["xs", "sm", "md", "lg"] as const).map((size) =>
        (["rounded", "circle", "hexagon"] as const).map((shape) =>
          ["W", "WM", "WMW", "WMWM"].map((initials) => (
            <ModelMark
              key={`${size} ${shape} ${initials}`}
              name="Wide"
              initials={initials}
              size={size}
              shape={shape}
            />
          )),
        ),
      )}
    </div>
  );
}
