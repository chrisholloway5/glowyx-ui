import { SkeletonRows } from "glowyx-ui";

export default function SkeletonLayoutsRows() {
  return (
    <div className="w-full max-w-sm">
      <SkeletonRows rows={4} media="circle" lines={2} />
    </div>
  );
}
