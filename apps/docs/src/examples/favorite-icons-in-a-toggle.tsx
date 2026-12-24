import {
  BookmarkToggleIcon,
  HeartToggleIcon,
  PinToggleIcon,
  StarToggleIcon,
  Toggle,
} from "glowyx-ui";

export default function FavoriteIconsInAToggle() {
  return (
    <div className="flex flex-wrap gap-3">
      <Toggle
        size="icon"
        variant="outline"
        aria-label="Like"
        className="data-pressed:[&_svg]:text-chart-2"
      >
        <HeartToggleIcon size="md" />
      </Toggle>
      <Toggle
        size="icon"
        variant="outline"
        aria-label="Favourite"
        className="data-pressed:[&_svg]:text-chart-3"
      >
        <StarToggleIcon size="md" />
      </Toggle>
      <Toggle
        size="icon"
        variant="outline"
        aria-label="Read later"
        defaultPressed
        className="data-pressed:[&_svg]:text-primary"
      >
        <BookmarkToggleIcon size="md" />
      </Toggle>
      <Toggle variant="outline" className="data-pressed:[&_svg]:text-primary">
        <PinToggleIcon /> Pin to the top
      </Toggle>
    </div>
  );
}
