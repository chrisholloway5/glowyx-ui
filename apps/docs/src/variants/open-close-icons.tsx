import {
  BookToggleIcon,
  BoxToggleIcon,
  FolderToggleIcon,
  LinkToggleIcon,
  LockToggleIcon,
  MailToggleIcon,
  PhoneToggleIcon,
  PlugToggleIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type openCloseIcons from "../content/items/open-close-icons.ts";

const icons = {
  lock: LockToggleIcon,
  folder: FolderToggleIcon,
  mail: MailToggleIcon,
  box: BoxToggleIcon,
  book: BookToggleIcon,
  link: LinkToggleIcon,
  plug: PlugToggleIcon,
  phone: PhoneToggleIcon,
};

export default function OpenCloseIconsVariant({
  icon,
  state,
  ...props
}: CombinationOf<typeof openCloseIcons>) {
  const Icon = icons[icon];
  return <Icon {...props} on={state === "on"} />;
}
