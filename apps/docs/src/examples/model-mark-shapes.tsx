import { ModelMark } from "glowyx-ui";

export default function ModelMarkShapes() {
  return (
    <div className="flex flex-col gap-4">
      {(["rounded", "circle", "hexagon"] as const).map((shape) => (
        <div key={shape} className="flex items-center gap-4">
          {(["xs", "sm", "md", "lg"] as const).map((size) => (
            <ModelMark key={size} name="Nova 3" shape={shape} size={size} tone="primary" />
          ))}
        </div>
      ))}
    </div>
  );
}
