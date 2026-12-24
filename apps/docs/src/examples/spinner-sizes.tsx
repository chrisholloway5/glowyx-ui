import { Spinner } from "glowyx-ui";

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

export default function SpinnerSizes() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      {sizes.map((size) => (
        <Spinner key={size} variant="track" size={size} label={`Loading, ${size}`} />
      ))}
    </div>
  );
}
