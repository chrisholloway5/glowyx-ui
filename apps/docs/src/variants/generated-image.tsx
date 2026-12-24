import { GeneratedImage } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type generatedImage from "../content/items/generated-image.ts";

const hills = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><path fill="#f0c9a0" d="M0 0h160v120H0z"/><circle cx="112" cy="42" r="13" fill="#fff4d8"/><path fill="#6d8f8a" d="M0 78l44-34 36 26 30-20 50 36v34H0z"/><path fill="#35585f" d="M0 98c40-16 90-12 160-4v26H0z"/></svg>',
)}`;

export default function GeneratedImageVariant({
  status,
  ...props
}: CombinationOf<typeof generatedImage>) {
  return (
    <div className="w-128 max-w-full">
      <GeneratedImage
        {...props}
        status={status}
        progress={status === "running" ? 40 : undefined}
        src={status === "done" ? hills : undefined}
        ratio={4 / 3}
        alt="Hills at sunrise"
        onRetry={status === "error" ? () => {} : undefined}
      />
    </div>
  );
}
