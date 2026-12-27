import {
  SourceItem,
  Sources,
  SourcesList,
  ToolCall,
  ToolCallContent,
  ToolCallInput,
  ToolCallOutput,
  ToolCallTrigger,
} from "glowyx-ui";
import { GlobeIcon } from "lucide-react";

export default function ToolCallWebSearch() {
  return (
    <ToolCall name="web_search" status="done" defaultOpen className="max-w-xl">
      <ToolCallTrigger icon={<GlobeIcon />} title="Searched the web" summary="3 pages" />
      <ToolCallContent>
        <ToolCallInput label="Question" value="night train Porto sleeping car winter timetable" />
        <ToolCallOutput label="Pages">
          {/* Open from the start: the line above has said how many there are. */}
          <Sources defaultOpen size="sm">
            <SourcesList>
              <SourceItem
                title="Night trains, winter timetable"
                href="https://trains.example/night"
              />
              <SourceItem title="Sleeping cars and beds" href="https://trains.example/sleeping" />
              <SourceItem
                title="Seven nights on seven trains"
                href="https://journal.example/seven"
                used={false}
              />
            </SourcesList>
          </Sources>
        </ToolCallOutput>
      </ToolCallContent>
    </ToolCall>
  );
}
