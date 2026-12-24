import { LikeButton } from "glowyx-ui";

export default function LikeButtonIcons() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <LikeButton label="Like" defaultCount={2_318} defaultPressed />
      <LikeButton icon="star" label="Add a star" defaultCount={847} defaultPressed />
      <LikeButton icon="thumb" label="Helpful" defaultCount={16} defaultPressed />
      <LikeButton icon="bookmark" label="Save for later" defaultPressed />
    </div>
  );
}
