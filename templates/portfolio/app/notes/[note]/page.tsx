import { Link, NextLink, PreviousLink, PreviousNext, Prose } from "glowyx-ui";
import { notFound } from "next/navigation";
import { Hang } from "@/components/hang";
import { pageOfNote, pages } from "@/content/site";
import { words } from "@/content/words";
import { metadataOf } from "@/lib/metadata";
import { dayOf, newest } from "@/lib/notes";

interface Props {
  params: Promise<{ note: string }>;
}

/** An address that isn't in the list is a wrong one. */
export const dynamicParams = false;
export const generateStaticParams = () => newest.map(({ id }) => ({ note: id }));

async function find({ params }: Props) {
  const { note: id } = await params;
  const at = newest.findIndex((note) => note.id === id);
  const note = newest[at];
  if (!note) notFound();
  return { note, newer: newest[at - 1], older: newest[at + 1] };
}

export async function generateMetadata(props: Props) {
  const { note } = await find(props);
  return metadataOf(pageOfNote(note));
}

export default async function NotePage(props: Props) {
  const { note, newer, older } = await find(props);
  return (
    <Hang
      margin={
        <p className="note lg:pt-4">
          <Link href={pages.notes.href}>{pages.notes.title}</Link>
          <br />
          <time dateTime={note.date}>{dayOf(note)}</time>
        </p>
      }
    >
      <article>
        <h1 className="display max-w-[56rem] text-[clamp(2.25rem,1.3rem+4.2vw,5rem)]">
          {note.title}
        </h1>
        <Prose size="lg" className="mt-10 max-w-[42rem]">
          {note.text}
        </Prose>
      </article>
      <PreviousNext label={words.moreNotes} variant="plain" className="mt-16 max-w-[42rem]">
        {newer && (
          <PreviousLink label={words.newer} title={newer.title} href={pageOfNote(newer).href} />
        )}
        {older && (
          <NextLink label={words.older} title={older.title} href={pageOfNote(older).href} />
        )}
      </PreviousNext>
    </Hang>
  );
}
