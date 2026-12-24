import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "glowyx-ui";
import { FolderPlus, Plus } from "lucide-react";

export default function EmptyStateBasic() {
  return (
    <EmptyState>
      <EmptyStateMedia variant="glow">
        <FolderPlus />
      </EmptyStateMedia>
      <EmptyStateTitle>No projects yet</EmptyStateTitle>
      <EmptyStateDescription>
        A project holds the files, tasks and people of one piece of work.
      </EmptyStateDescription>
      <EmptyStateActions>
        <Button>
          <Plus aria-hidden="true" />
          New project
        </Button>
        <Button variant="outline">Import one</Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
