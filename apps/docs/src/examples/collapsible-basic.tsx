import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger } from "glowyx-ui";

export default function CollapsibleBasic() {
  return (
    <Collapsible className="w-full max-w-sm">
      <div className="flex items-center justify-between gap-4">
        <span className="font-medium text-sm">Order #4021</span>
        <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>
          Show items
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <ul className="list-disc ps-5 pt-2 text-sm">
          <li>Notebook</li>
          <li>Pen set</li>
          <li>Desk lamp</li>
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
