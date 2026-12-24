import {
  NavRail,
  NavRailContent,
  NavRailItem,
  NavRailPanel,
  SidebarProvider,
  SidebarTrigger,
} from "glowyx-ui";
import { History, ListTree, MessageSquare } from "lucide-react";

const comments = [
  { who: "Ines", text: "Can we say which harbour it was?" },
  { who: "Tomek", text: "The second paragraph repeats the first." },
];

export default function NavRailTools() {
  return (
    <SidebarProvider className="h-96 min-h-0 overflow-clip rounded-lg border border-border">
      <main className="min-w-0 flex-1 overflow-y-auto p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold text-lg">The last ferry</h3>
          <SidebarTrigger size="sm" label="Tools" />
        </div>
        <p className="mt-3 max-w-prose text-sm leading-relaxed">
          Nobody had told the pilot that the lights would be off. He knew the water by its sound,
          and steered for the place where it was quiet.
        </p>
      </main>
      <NavRail side="end" label="Tools" defaultValue="comments" panelWidth="13rem" resizable>
        <NavRailContent>
          <NavRailItem value="outline" label="Outline" icon={<ListTree />} />
          <NavRailItem value="comments" label="Comments" icon={<MessageSquare />} badge={2} />
          <NavRailItem value="history" label="History" icon={<History />} />
        </NavRailContent>
        <NavRailPanel value="outline" label="Outline">
          <ol className="grid list-decimal gap-2 ps-7 pe-2 text-sm">
            <li>Without lights</li>
            <li>The quiet place</li>
            <li>What the pilot heard</li>
          </ol>
        </NavRailPanel>
        <NavRailPanel value="comments" label="Comments">
          <ul className="grid gap-3 px-2 text-sm">
            {comments.map(({ who, text }) => (
              <li key={who} className="rounded-md border border-border bg-card p-3">
                <span className="font-medium">{who}</span>
                <p className="mt-1 text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </NavRailPanel>
        <NavRailPanel value="history" label="History">
          <ul className="grid gap-2 px-2 text-sm">
            <li>Today, 10:42</li>
            <li>Yesterday, 17:05</li>
          </ul>
        </NavRailPanel>
      </NavRail>
    </SidebarProvider>
  );
}
