import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "glowyx-ui";
import { Paperclip } from "lucide-react";

export default function EmptyStateInline() {
  return (
    <aside aria-label="Task details" className="w-full max-w-xs rounded-lg border border-border">
      <h2 className="border-border border-b px-4 py-3 font-medium text-sm">Attachments</h2>
      <EmptyState size="sm" layout="inline">
        <EmptyStateMedia>
          <Paperclip />
        </EmptyStateMedia>
        <EmptyStateTitle>No files yet</EmptyStateTitle>
        <EmptyStateDescription>Drop one on the task, or pick one.</EmptyStateDescription>
        <EmptyStateActions>
          <Button variant="outline" size="sm">
            Add a file
          </Button>
        </EmptyStateActions>
      </EmptyState>
    </aside>
  );
}
