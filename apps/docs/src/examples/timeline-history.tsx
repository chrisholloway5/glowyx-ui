import {
  Avatar,
  AvatarFallback,
  Timeline,
  TimelineContent,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "glowyx-ui";
import { FileSignatureIcon } from "lucide-react";

export default function TimelineHistory() {
  return (
    <Timeline marker="icon" label="What happened to the contract" className="max-w-md">
      <TimelineItem state="done">
        <TimelineMarker>
          <FileSignatureIcon />
        </TimelineMarker>
        <TimelineContent>
          <TimelineTitle>Signed by both sides</TimelineTitle>
          <TimelineTime dateTime="2026-12-18T16:30">18 December, 16:30</TimelineTime>
        </TimelineContent>
      </TimelineItem>
      <TimelineItem>
        <TimelineMarker>
          <Avatar>
            <AvatarFallback>JK</AvatarFallback>
          </Avatar>
        </TimelineMarker>
        <TimelineContent>
          <TimelineTitle>Jonas Keller asked for a change</TimelineTitle>
          <TimelineTime dateTime="2026-12-16T11:02">16 December, 11:02</TimelineTime>
          <TimelineDescription className="mt-1.5 rounded-md border border-border bg-card px-3 py-2">
            Could the notice period be three months instead of six?
          </TimelineDescription>
        </TimelineContent>
      </TimelineItem>
      <TimelineItem>
        <TimelineMarker>
          <Avatar>
            <AvatarFallback>MO</AvatarFallback>
          </Avatar>
        </TimelineMarker>
        <TimelineContent>
          <TimelineTitle>Mina Osei sent the first draft</TimelineTitle>
          <TimelineTime dateTime="2026-12-14T09:20">14 December, 09:20</TimelineTime>
        </TimelineContent>
      </TimelineItem>
    </Timeline>
  );
}
