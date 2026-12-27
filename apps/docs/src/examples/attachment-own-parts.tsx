import { Attachment, AttachmentInfo, AttachmentList, AttachmentMedia } from "glowyx-ui";
import { CalendarDaysIcon } from "lucide-react";

export default function AttachmentOwnParts() {
  return (
    <AttachmentList>
      <Attachment variant="row" name="Lease 2026.pdf" bytes={248_000} href="#lease">
        <AttachmentMedia />
        <AttachmentInfo>12 pages, signed in March</AttachmentInfo>
      </Attachment>
      <Attachment variant="row" name="Visit to Hill Street 4" type="text/calendar" href="#visit">
        <AttachmentMedia>
          <CalendarDaysIcon aria-hidden="true" className="size-5 text-primary" />
        </AttachmentMedia>
        <AttachmentInfo>Friday, 10:00 to 11:00</AttachmentInfo>
      </Attachment>
    </AttachmentList>
  );
}
