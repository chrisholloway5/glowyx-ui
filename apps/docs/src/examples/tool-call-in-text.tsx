import {
  ToolCall,
  ToolCallContent,
  ToolCallInput,
  ToolCallOutput,
  ToolCallTrigger,
} from "glowyx-ui";
import { ShipIcon, WavesIcon } from "lucide-react";

export default function ToolCallInText() {
  return (
    <div className="max-w-lg text-[0.9375rem] leading-7">
      The boat can leave the harbour from 9:30 on{" "}
      <ToolCall name="get_tides" status="done" variant="compact">
        <ToolCallTrigger icon={<WavesIcon />} title="Tides" />
        <ToolCallContent>
          <ToolCallOutput
            label={null}
            value={{ high: ["10:42", "23:05"], low: ["04:31", "16:50"] }}
          />
        </ToolCallContent>
      </ToolCall>
      , and there is room for six on Thursday{" "}
      <ToolCall name="find_boats" status="done" variant="compact">
        <ToolCallTrigger icon={<ShipIcon />} title="Boats" summary="2 found" />
        <ToolCallContent>
          <ToolCallInput value={{ day: "2027-01-14", people: 6 }} />
          <ToolCallOutput value={["Albatross, 9:30", "Kittiwake, 11:15"]} />
        </ToolCallContent>
      </ToolCall>
      . Take the first one: the second is back only after dark.
    </div>
  );
}
