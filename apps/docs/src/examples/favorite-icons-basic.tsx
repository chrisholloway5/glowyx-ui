import {
  BookmarkToggleIcon,
  HeartToggleIcon,
  PinToggleIcon,
  StarToggleIcon,
  ThumbToggleIcon,
} from "glowyx-ui";

const icons = [
  { name: "Heart", Icon: HeartToggleIcon, colour: "data-on:text-chart-2" },
  { name: "Star", Icon: StarToggleIcon, colour: "data-on:text-chart-3" },
  { name: "Bookmark", Icon: BookmarkToggleIcon, colour: "data-on:text-primary" },
  { name: "Thumb", Icon: ThumbToggleIcon, colour: "data-on:text-primary" },
  { name: "Pin", Icon: PinToggleIcon, colour: "data-on:text-primary" },
];

export default function FavoriteIconsBasic() {
  return (
    <ul className="flex flex-wrap justify-center gap-x-8 gap-y-6 text-sm">
      {icons.map(({ name, Icon, colour }) => (
        <li key={name} className="flex flex-col items-center gap-2">
          <span className="flex gap-3">
            <Icon size={28} on={false} className="text-muted-foreground" />
            <Icon size={28} on className={colour} />
            <Icon size={28} on fill="soft" className={colour} />
          </span>
          {name}
        </li>
      ))}
    </ul>
  );
}
