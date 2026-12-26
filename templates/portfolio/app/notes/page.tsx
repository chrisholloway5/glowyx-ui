import { Hang } from "@/components/hang";
import { NoteList } from "@/components/note-list";
import { sentence } from "@/content/notes";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.notes);

export default function Notes() {
  return (
    <Hang
      margin={<h1 className="font-semibold text-lg tracking-tight lg:pt-3">{pages.notes.title}</h1>}
    >
      <p className="display text-[clamp(2.125rem,1.1rem+4.4vw,5.25rem)]">{sentence}</p>
      <div className="mt-12 sm:mt-16">
        <NoteList />
      </div>
    </Hang>
  );
}
