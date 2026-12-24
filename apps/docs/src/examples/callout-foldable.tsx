import { Callout, Collapsible, CollapsibleContent, CollapsibleTrigger } from "glowyx-ui";
import { ChevronDown } from "lucide-react";

export default function CalloutFoldable() {
  return (
    <Callout tone="brand" className="w-full max-w-lg">
      <Collapsible>
        <CollapsibleTrigger className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-sm text-start font-semibold">
          How we count active users
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 transition-transform duration-150 group-data-panel-open:rotate-180 motion-reduce:transition-none"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <p className="pt-1">
            Someone is active on a day when they open a project or change something in it. Signing
            in alone doesn't count, and neither do visits through a shared link.
          </p>
        </CollapsibleContent>
      </Collapsible>
    </Callout>
  );
}
