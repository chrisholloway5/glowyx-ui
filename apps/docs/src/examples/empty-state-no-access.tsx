import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "glowyx-ui";
import { LockKeyhole } from "lucide-react";

export default function EmptyStateNoAccess() {
  return (
    <EmptyState variant="card" className="max-w-lg">
      <EmptyStateMedia>
        <LockKeyhole />
      </EmptyStateMedia>
      <EmptyStateTitle>You can't see salaries</EmptyStateTitle>
      <EmptyStateDescription>
        Only people in Finance can. Marta Lindqvist looks after who is in it.
      </EmptyStateDescription>
      <EmptyStateActions>
        <Button variant="outline">Ask Marta for access</Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
