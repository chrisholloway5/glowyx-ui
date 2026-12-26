import { notFound } from "next/navigation";
import { Hang } from "@/components/hang";
import { NoteList } from "@/components/note-list";
import { sentence } from "@/content/notes";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";
import { newest } from "@/lib/notes";

export const metadata = metadataOf(pages.notes);

export default function Notes() {
  // Nothing leads here then, and an empty page is worse than none.
  if (newest.length === 0) notFound();
  return (
    <Hang margin={<h1 className="title text-lg lg:pt-3">{pages.notes.title}</h1>}>
      <p className="display text-[clamp(2.125rem,1.1rem+4vw,4.75rem)]">{sentence}</p>
      <div className="mt-12 sm:mt-16">
        <NoteList />
      </div>
    </Hang>
  );
}
