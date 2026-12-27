import {
  AnimatedCheckIcon,
  AnimatedCloseIcon,
  AnimatedCopyIcon,
  AnimatedEditIcon,
  AnimatedFilterIcon,
  AnimatedMoreIcon,
  AnimatedPlusIcon,
  AnimatedSaveIcon,
  AnimatedSearchIcon,
  AnimatedSettingsIcon,
  AnimatedSlidersIcon,
  AnimatedTrashIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type animatedActions from "../content/items/animated-actions.ts";

const icons = {
  plus: AnimatedPlusIcon,
  close: AnimatedCloseIcon,
  check: AnimatedCheckIcon,
  edit: AnimatedEditIcon,
  trash: AnimatedTrashIcon,
  copy: AnimatedCopyIcon,
  save: AnimatedSaveIcon,
  search: AnimatedSearchIcon,
  filter: AnimatedFilterIcon,
  settings: AnimatedSettingsIcon,
  sliders: AnimatedSlidersIcon,
  more: AnimatedMoreIcon,
};

export default function AnimatedActionsVariant({
  icon,
  ...props
}: CombinationOf<typeof animatedActions>) {
  const Icon = icons[icon];
  return <Icon {...props} />;
}
