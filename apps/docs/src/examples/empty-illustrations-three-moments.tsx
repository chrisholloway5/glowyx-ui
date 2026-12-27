import {
  AllDoneIllustration,
  Button,
  EmptyListIllustration,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  NoResultsIllustration,
} from "glowyx-ui";

const moments = [
  {
    Picture: EmptyListIllustration,
    title: "No tasks yet",
    text: "Write down the first thing that comes to mind.",
    action: "Add a task",
  },
  {
    Picture: NoResultsIllustration,
    title: "No task with “fence”",
    text: "Your 12 other tasks are still there.",
    action: "Clear the search",
  },
  {
    Picture: AllDoneIllustration,
    title: "All done",
    text: "You finished four tasks today.",
    action: "See them",
  },
];

export default function EmptyIllustrationsThreeMoments() {
  return (
    <div className="grid w-full max-w-4xl gap-4 sm:grid-cols-3">
      {moments.map(({ Picture, title, text, action }) => (
        <EmptyState key={title} variant="card" className="p-4">
          <EmptyStateMedia variant="bare">
            <Picture />
          </EmptyStateMedia>
          <EmptyStateTitle>{title}</EmptyStateTitle>
          <EmptyStateDescription>{text}</EmptyStateDescription>
          <EmptyStateActions>
            <Button variant="outline" size="sm">
              {action}
            </Button>
          </EmptyStateActions>
        </EmptyState>
      ))}
    </div>
  );
}
