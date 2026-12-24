import { Indicator } from "glowyx-ui";
import { ArchiveIcon, InboxIcon, SparklesIcon } from "lucide-react";

const rowClasses =
  "flex items-center gap-3 rounded-md px-3 py-2 text-sm outline-ring hover:bg-muted focus-visible:outline-[3px] [&>svg]:size-4 [&>svg]:text-muted-foreground";

export default function IndicatorInAList() {
  return (
    <nav aria-label="Folders" className="w-64 max-w-full">
      <ul className="flex flex-col gap-1">
        <li>
          <a href="#inbox" className={rowClasses}>
            <InboxIcon aria-hidden="true" />
            <span className="flex-1">Inbox</span>
            <Indicator count={12} label="12 unread" />
          </a>
        </li>
        <li>
          <a href="#summaries" className={rowClasses}>
            <SparklesIcon aria-hidden="true" />
            <span className="flex-1">Summaries</span>
            <Indicator content="New" tone="brand" label="new" />
          </a>
        </li>
        <li>
          <a href="#archive" className={rowClasses}>
            <ArchiveIcon aria-hidden="true" />
            <span className="flex-1">Archive</span>
            {/* Nothing to say, so nothing is drawn. */}
            <Indicator count={0} label="0 unread" />
          </a>
        </li>
      </ul>
    </nav>
  );
}
