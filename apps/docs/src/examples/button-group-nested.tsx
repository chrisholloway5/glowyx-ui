import { Button, ButtonGroup } from "glowyx-ui";
import { Archive, Clock, MailOpen, Tag, Trash2 } from "lucide-react";

export default function ButtonGroupNested() {
  return (
    <ButtonGroup attached={false} aria-label="Three messages selected">
      <ButtonGroup aria-label="Put away">
        <Button variant="outline" size="sm">
          <Archive aria-hidden="true" />
          Archive
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Delete">
          <Trash2 aria-hidden="true" />
        </Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Keep for later">
        <Button variant="outline" size="icon-sm" aria-label="Mark as unread">
          <MailOpen aria-hidden="true" />
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Snooze">
          <Clock aria-hidden="true" />
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Add a label">
          <Tag aria-hidden="true" />
        </Button>
      </ButtonGroup>
    </ButtonGroup>
  );
}
