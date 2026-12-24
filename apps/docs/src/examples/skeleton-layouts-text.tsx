import { SkeletonText } from "glowyx-ui";

export default function SkeletonLayoutsText() {
  return (
    <div className="w-full max-w-md space-y-3">
      <SkeletonText lines={1} lastLine={0.5} className="text-2xl" />
      <SkeletonText lines={4} />
    </div>
  );
}
