import {
  BookmarkToggleIcon,
  HeartToggleIcon,
  PinToggleIcon,
  StarToggleIcon,
  ThumbToggleIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type favoriteIcons from "../content/items/favorite-icons.ts";

const icons = {
  heart: HeartToggleIcon,
  star: StarToggleIcon,
  bookmark: BookmarkToggleIcon,
  thumb: ThumbToggleIcon,
  pin: PinToggleIcon,
};

export default function FavoriteIconsVariant({
  icon,
  state,
  ...props
}: CombinationOf<typeof favoriteIcons>) {
  const Icon = icons[icon];
  return <Icon {...props} on={state === "on"} />;
}
