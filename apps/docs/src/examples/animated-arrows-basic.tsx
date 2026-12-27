import {
  AnimatedArrowDownIcon,
  AnimatedArrowLeftIcon,
  AnimatedArrowLeftRightIcon,
  AnimatedArrowRightIcon,
  AnimatedArrowUpDownIcon,
  AnimatedArrowUpIcon,
  AnimatedArrowUpRightIcon,
  AnimatedChevronDownIcon,
  AnimatedChevronRightIcon,
  AnimatedChevronsUpDownIcon,
  AnimatedCornerDownLeftIcon,
  AnimatedExternalLinkIcon,
} from "glowyx-ui";

const icons = [
  { name: "Arrow right", Icon: AnimatedArrowRightIcon },
  { name: "Arrow left", Icon: AnimatedArrowLeftIcon },
  { name: "Arrow up", Icon: AnimatedArrowUpIcon },
  { name: "Arrow down", Icon: AnimatedArrowDownIcon },
  { name: "Arrow up right", Icon: AnimatedArrowUpRightIcon },
  { name: "External link", Icon: AnimatedExternalLinkIcon },
  { name: "Corner down left", Icon: AnimatedCornerDownLeftIcon },
  { name: "Chevron right", Icon: AnimatedChevronRightIcon },
  { name: "Chevron down", Icon: AnimatedChevronDownIcon },
  { name: "Chevrons up down", Icon: AnimatedChevronsUpDownIcon },
  { name: "Arrow left right", Icon: AnimatedArrowLeftRightIcon },
  { name: "Arrow up down", Icon: AnimatedArrowUpDownIcon },
];

export default function AnimatedArrowsBasic() {
  return (
    <ul className="grid w-full max-w-2xl grid-cols-2 gap-3 text-center text-sm sm:grid-cols-4">
      {icons.map(({ name, Icon }) => (
        // A pointer anywhere on the tile plays its icon.
        <li
          key={name}
          data-icon-trigger
          className="flex flex-col items-center gap-3 rounded-lg border border-border p-4"
        >
          <Icon size={28} />
          {name}
        </li>
      ))}
    </ul>
  );
}
