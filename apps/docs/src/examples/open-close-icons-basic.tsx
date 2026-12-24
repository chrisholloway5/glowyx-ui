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

const icons = [
  { name: "Lock", Icon: LockToggleIcon, off: "Locked", on: "Unlocked" },
  { name: "Folder", Icon: FolderToggleIcon, off: "Closed", on: "Open" },
  { name: "Mail", Icon: MailToggleIcon, off: "Unread", on: "Read" },
  { name: "Box", Icon: BoxToggleIcon, off: "Packed", on: "Unpacked" },
  { name: "Book", Icon: BookToggleIcon, off: "Closed", on: "Open" },
  { name: "Link", Icon: LinkToggleIcon, off: "Apart", on: "Linked" },
  { name: "Plug", Icon: PlugToggleIcon, off: "Unplugged", on: "Connected" },
  { name: "Phone", Icon: PhoneToggleIcon, off: "Call", on: "Hang up" },
];

export default function OpenCloseIconsBasic() {
  return (
    <ul className="grid w-full max-w-2xl gap-x-10 gap-y-4 text-sm sm:grid-cols-2">
      {icons.map(({ name, Icon, off, on }) => (
        <li key={name} className="grid grid-cols-2 gap-4">
          <span className="flex min-w-0 items-center gap-3">
            <Icon size={28} on={false} />
            <span className="min-w-0 wrap-break-word">{off}</span>
          </span>
          <span className="flex min-w-0 items-center gap-3">
            <Icon size={28} on />
            <span className="min-w-0 wrap-break-word">{on}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
