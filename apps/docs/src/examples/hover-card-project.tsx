import {
  Badge,
  Button,
  HoverCard,
  HoverCardContent,
  HoverCardFacts,
  HoverCardHeader,
  HoverCardMedia,
  HoverCardTrigger,
  Progress,
} from "glowyx-ui";
import { FolderKanban } from "lucide-react";

export default function HoverCardProject() {
  return (
    <HoverCard>
      <HoverCardTrigger render={<Button variant="outline" size="sm" />}>
        <FolderKanban /> Harbour redesign
      </HoverCardTrigger>
      <HoverCardContent align="start">
        <HoverCardMedia className="bg-linear-to-br from-primary to-primary/30" />
        <HoverCardHeader
          name={<a href="#harbour">Harbour redesign</a>}
          description="A calmer home page for visitors"
        >
          <Badge variant="success">On track</Badge>
        </HoverCardHeader>
        <HoverCardFacts
          items={[
            { label: "Lead", value: "Ines Moreau" },
            { label: "Due", value: "12 March" },
            { label: "Tasks done", value: "18 of 24" },
          ]}
        />
        <Progress value={75} aria-label="Tasks done" />
      </HoverCardContent>
    </HoverCard>
  );
}
