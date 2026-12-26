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

const icons = [
  { name: "Add", Icon: AnimatedPlusIcon },
  { name: "Close", Icon: AnimatedCloseIcon },
  { name: "Check", Icon: AnimatedCheckIcon },
  { name: "Edit", Icon: AnimatedEditIcon },
  { name: "Delete", Icon: AnimatedTrashIcon },
  { name: "Copy", Icon: AnimatedCopyIcon },
  { name: "Save", Icon: AnimatedSaveIcon },
  { name: "Search", Icon: AnimatedSearchIcon },
  { name: "Filter", Icon: AnimatedFilterIcon },
  { name: "Settings", Icon: AnimatedSettingsIcon },
  { name: "Sliders", Icon: AnimatedSlidersIcon },
  { name: "More", Icon: AnimatedMoreIcon },
];

export default function AnimatedActionsBasic() {
  return (
    <ul className="grid w-full max-w-2xl grid-cols-2 gap-2 text-sm sm:grid-cols-4 md:grid-cols-6">
      {icons.map(({ name, Icon }) => (
        // The whole tile plays its icon.
        <li
          key={name}
          data-icon-trigger
          className="flex min-w-0 flex-col items-center gap-3 rounded-lg px-2 py-4 text-center hover:bg-muted"
        >
          <Icon size={32} />
          {name}
        </li>
      ))}
    </ul>
  );
}
