import {
  EmptyState,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  NoEventsIllustration,
  NoFilesIllustration,
  NoMembersIllustration,
} from "glowyx-ui";

const parts = [
  {
    name: "People",
    Picture: NoMembersIllustration,
    title: "Only you",
    text: "Share the project, and the others stand here.",
  },
  {
    name: "Files",
    Picture: NoFilesIllustration,
    title: "No files",
    text: "Drop one here, or pick it from your computer.",
  },
  {
    name: "Dates",
    Picture: NoEventsIllustration,
    title: "Nothing planned",
    text: "Dates of the tasks show up by themselves.",
  },
];

export default function EmptyIllustrationsSidePanel() {
  return (
    <aside
      aria-label="About this project"
      className="w-full max-w-sm divide-y divide-border rounded-xl border border-border px-4"
    >
      {parts.map(({ name, Picture, title, text }) => (
        <section key={name} aria-label={name} className="py-4">
          <h3 className="font-medium text-muted-foreground text-sm">{name}</h3>
          <EmptyState size="sm" layout="inline" className="px-0 pb-0">
            <EmptyStateMedia variant="bare">
              <Picture size="sm" tone="neutral" />
            </EmptyStateMedia>
            <EmptyStateTitle render={<p />}>{title}</EmptyStateTitle>
            <EmptyStateDescription>{text}</EmptyStateDescription>
          </EmptyState>
        </section>
      ))}
    </aside>
  );
}
