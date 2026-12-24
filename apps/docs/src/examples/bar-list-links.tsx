import { BarList } from "glowyx-ui";
import { BookOpenIcon, CircleHelpIcon, NewspaperIcon, WrenchIcon } from "lucide-react";

const guides = [
  {
    name: "Getting started",
    description: "The first hour, step by step",
    value: 1820,
    href: "#getting-started",
    icon: <BookOpenIcon />,
  },
  {
    name: "Common questions",
    description: "Orders, returns and invoices",
    value: 1240,
    href: "#questions",
    icon: <CircleHelpIcon />,
  },
  {
    name: "Repairs",
    description: "What you can mend yourself",
    value: 760,
    href: "#repairs",
    icon: <WrenchIcon />,
  },
  {
    name: "News",
    description: "What has changed",
    value: 430,
    href: "#news",
    icon: <NewspaperIcon />,
  },
];

export default function BarListLinks() {
  return (
    <BarList
      data={guides}
      label="Most read guides"
      color="var(--chart-4)"
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
