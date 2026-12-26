import {
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  LinkArea,
  LinkOverlay,
} from "glowyx-ui";
import { pageOfNote } from "@/content/site";
import { words } from "@/content/words";
import { dayOf, newest } from "@/lib/notes";

export interface NoteListProps {
  /** How many of them, the newest. Default: all. */
  most?: number;
  headingLevel?: 2 | 3;
}

/** The notes with their days, the newest first. */
export function NoteList({ most = newest.length, headingLevel = 2 }: NoteListProps) {
  const Title = `h${headingLevel}` as "h2";
  if (newest.length === 0) {
    return (
      <EmptyState>
        <EmptyStateTitle>{words.noNotes.title}</EmptyStateTitle>
        <EmptyStateDescription>{words.noNotes.text}</EmptyStateDescription>
      </EmptyState>
    );
  }
  return (
    <ul className="border-border border-t">
      {newest.slice(0, most).map((note) => (
        <LinkArea
          key={note.id}
          render={<li />}
          className="group grid grid-cols-1 gap-x-10 gap-y-2 border-border border-b py-7 md:grid-cols-[minmax(0,1fr)_11rem]"
        >
          <div className="min-w-0 max-w-[44rem]">
            <Title className="font-semibold text-2xl leading-tight tracking-tight">
              <LinkOverlay
                href={pageOfNote(note).href}
                tone="default"
                variant="plain"
                className="decoration-2 decoration-primary underline-offset-4 group-hover:underline"
              >
                {note.title}
              </LinkOverlay>
            </Title>
            <p className="mt-2 text-pretty text-muted-foreground">{note.description}</p>
          </div>
          <time dateTime={note.date} className="note max-md:-order-1 md:pt-2 md:text-end">
            {dayOf(note)}
          </time>
        </LinkArea>
      ))}
    </ul>
  );
}
