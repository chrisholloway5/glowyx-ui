import { HoverHighlight, HoverHighlightItem } from "glowyx-ui";
import { CloudIcon, DatabaseIcon, GitBranchIcon, MailIcon } from "lucide-react";

const tools = [
  { name: "Hosting", icon: CloudIcon },
  { name: "Database", icon: DatabaseIcon },
  { name: "Code", icon: GitBranchIcon },
  { name: "Mail", icon: MailIcon },
];

export default function HoverHighlightOutline() {
  return (
    <HoverHighlight variant="outline" className="w-full max-w-lg">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tools.map(({ name, icon: Icon }) => (
          <li key={name}>
            <HoverHighlightItem
              value={name}
              render={
                <a
                  href={`#${name.toLowerCase()}`}
                  className="flex flex-col items-center gap-2 rounded-2xl py-5 text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <Icon aria-hidden="true" className="size-6 text-muted-foreground" />
                  {name}
                </a>
              }
            />
          </li>
        ))}
      </ul>
    </HoverHighlight>
  );
}
