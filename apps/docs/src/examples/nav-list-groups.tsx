import {
  NavList,
  NavListAction,
  NavListBadge,
  NavListGroup,
  NavListIcon,
  NavListItem,
  NavListLabel,
  NavListLink,
} from "glowyx-ui";
import { Archive, Hash, Inbox, Plus, Send } from "lucide-react";

export default function NavListGroups() {
  return (
    <NavList label="Mail" defaultOpenGroups={["labels"]} className="max-w-64">
      <NavListGroup label="Mailboxes">
        <NavListItem>
          <NavListLink href="#" current>
            <NavListIcon>
              <Inbox />
            </NavListIcon>
            Inbox
            <NavListBadge value={12} label="12 unread" />
          </NavListLink>
        </NavListItem>
        <NavListItem>
          <NavListLink href="#">
            <NavListIcon>
              <Send />
            </NavListIcon>
            Sent
          </NavListLink>
        </NavListItem>
        <NavListItem>
          <NavListLink href="#">
            <NavListIcon>
              <Archive />
            </NavListIcon>
            Archive
            <NavListBadge value={3480} label="3,480 messages" variant="outline" />
          </NavListLink>
        </NavListItem>
      </NavListGroup>
      <NavListGroup
        collapsible
        value="labels"
        label={
          <NavListLabel
            action={
              <NavListAction aria-label="New label">
                <Plus />
              </NavListAction>
            }
          >
            Labels
          </NavListLabel>
        }
      >
        {["Receipts", "Travel", "Letters to the residents’ association"].map((name) => (
          <NavListItem key={name}>
            <NavListLink href="#">
              <NavListIcon>
                <Hash />
              </NavListIcon>
              {name}
            </NavListLink>
          </NavListItem>
        ))}
      </NavListGroup>
    </NavList>
  );
}
