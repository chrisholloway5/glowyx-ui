import type { ContentFile } from "./files";
import { kept, readFolder } from "./files";

export interface Person {
  id: string;
  name: string;
  /** Everybody uses it. */
  firstName: string;
  role: string;
  order: number;
  /** One of those who answer for the office. */
  leads: boolean;
  /** One sentence that they have said themselves. */
  words: string | undefined;
  /** A file of public/pictures/, and what it shows. */
  picture: string;
  /** The same person without anything around them, to stand on the page. */
  cut: string | undefined;
  alt: string;
  file: ContentFile;
}

function readPerson(file: ContentFile): Person {
  const name = file.text("name");
  const person: Person = {
    id: file.id,
    name,
    firstName: file.maybe("called") ?? name.split(" ")[0] ?? name,
    role: file.text("role"),
    order: file.maybeNumber("order") ?? Number.POSITIVE_INFINITY,
    leads: file.is("leads"),
    words: file.maybe("words"),
    picture: file.text("picture"),
    cut: file.maybe("cut"),
    alt: file.text("alt"),
    file,
  };
  file.end();
  const other = file.blocks.find(({ kind }) => kind !== "paragraph");
  if (other)
    throw file.wrongIn(other, "somebody has paragraphs, and no headings, lists or quotations");
  return person;
}

/** Everybody, by their `order`, and those without one by the alphabet after them. */
export const allPeople = kept(() =>
  readFolder("people")
    .map(readPerson)
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
);

/** Somebody whom another file names. If they have left, the build says in which file they are still needed. */
export function personIn(file: ContentFile, key: string, id = file.text(key)): Person {
  const person = allPeople().find((each) => each.id === id);
  if (!person) throw file.wrong(key, `there is no content/people/${id}.md`);
  return person;
}
