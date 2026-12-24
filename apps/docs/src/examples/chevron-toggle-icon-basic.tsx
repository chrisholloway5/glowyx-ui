import {
  Button,
  ChevronToggleIcon,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "glowyx-ui";

export default function ChevronToggleIconBasic() {
  return (
    <Collapsible className="w-full max-w-sm">
      <CollapsibleTrigger render={<Button variant="outline" />}>
        Opening hours
        <ChevronToggleIcon className="text-muted-foreground" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-3">Monday to Friday from 8 to 18, Saturday from 9 to 13.</p>
      </CollapsibleContent>
    </Collapsible>
  );
}
