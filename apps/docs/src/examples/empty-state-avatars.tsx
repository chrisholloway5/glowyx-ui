import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "glowyx-ui";
import { Plus, UserRound } from "lucide-react";

export default function EmptyStateAvatars() {
  return (
    <EmptyState variant="dashed" className="max-w-lg">
      <EmptyStateMedia variant="bare">
        <AvatarGroup>
          <Avatar>
            <AvatarFallback>You</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>
              <UserRound className="size-4" />
            </AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>
              <Plus className="size-4" />
            </AvatarFallback>
          </Avatar>
        </AvatarGroup>
      </EmptyStateMedia>
      <EmptyStateTitle>It's only you so far</EmptyStateTitle>
      <EmptyStateDescription>
        People you invite can comment at once, and edit when you let them.
      </EmptyStateDescription>
      <EmptyStateActions>
        <Button>Invite people</Button>
        <Button variant="ghost">Copy a link</Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
