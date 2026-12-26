import {
  ToolApproval,
  ToolApprovalActions,
  ToolApprovalDetails,
  ToolApprovalReceipt,
  ToolApprovalTitle,
  ToolCall,
  ToolCallContent,
  ToolCallError,
  ToolCallInput,
  ToolCallOutput,
  ToolCallTrigger,
} from "glowyx-ui";
import { BedDoubleIcon, CalendarIcon, DoorOpenIcon, MailIcon, TrainIcon } from "lucide-react";

export default function ToolCallStates() {
  return (
    <div className="w-full max-w-xl">
      <ToolCall name="read_calendar" status="done" variant="line">
        <ToolCallTrigger
          icon={<CalendarIcon />}
          title="Read the calendar"
          summary="3 free mornings"
        />
        <ToolCallContent>
          <ToolCallOutput value={["2027-01-12", "2027-01-14", "2027-01-15"]} />
        </ToolCallContent>
      </ToolCall>
      <ToolCall name="find_trains" status="error" variant="line">
        <ToolCallTrigger icon={<TrainIcon />} title="Looked for a train" />
        <ToolCallError message="The railway's server didn't answer." />
        <ToolCallContent>
          <ToolCallInput value={{ from: "Leeds", to: "Windermere", day: "2027-01-14" }} />
        </ToolCallContent>
      </ToolCall>
      <ToolCall name="find_hotels" status="stopped" variant="line">
        <ToolCallTrigger icon={<BedDoubleIcon />} title="Looked for a hotel" />
      </ToolCall>
      <ToolCall name="book_room" status="waiting" variant="line">
        <ToolCallTrigger icon={<DoorOpenIcon />} title="Book the room by the lake" />
        <ToolCallContent>
          <ToolApproval size="sm">
            <ToolApprovalTitle>Book it for €80?</ToolApprovalTitle>
            <ToolApprovalReceipt />
            <ToolApprovalDetails>Thursday 14 January, 9:30 to 12:00</ToolApprovalDetails>
            <ToolApprovalActions />
          </ToolApproval>
        </ToolCallContent>
      </ToolCall>
      <ToolCall name="write_text" status="running" variant="line">
        <ToolCallTrigger title="Writing the invitation" />
      </ToolCall>
      <ToolCall name="send_mail" status="pending" variant="line">
        <ToolCallTrigger icon={<MailIcon />} title="Send it to six people" />
      </ToolCall>
    </div>
  );
}
