import { BarList } from "glowyx-ui";
import { BookOpenIcon, CircleHelpIcon, NewspaperIcon, WrenchIcon } from "lucide-react";

const guides = [
  { name: "Getting started", value: 1820, href: "#getting-started", icon: <BookOpenIcon /> },
  { name: "Common questions", value: 1240, href: "#questions", icon: <CircleHelpIcon /> },
  { name: "Repairs", value: 760, href: "#repairs", icon: <WrenchIcon /> },
  { name: "News", value: 430, href: "#news", icon: <NewspaperIcon /> },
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
