"use client";

import { VirtualList } from "glowyx-ui";

const surnames =
  "Abel Adler Almeida Baker Berg Bianchi Bruun Castro Conti Cruz Dahl Dvorak Eklund Ferrari Fischer Grant Haas Holm Hughes Ito Jansen Keller Kowalski Lang Larsen Moreau Murphy Nagy Novak Olsen Patel Petrov Quinn Rossi Ruiz Sato Schmidt Silva Tanaka Urban Vogel Weber Wood Yilmaz Zeman".split(
    " ",
  );
const names =
  "Ada Bruno Clara Elif Farid Greta Hugo Ines Mila Noah Olga Pavel Rosa Tilda Vera".split(" ");

const contacts = surnames.flatMap((surname) => names.map((name) => `${surname}, ${name}`));
// A group begins wherever the first letter is another one.
const groups = contacts.flatMap((contact, index) => {
  const letter = contact.charAt(0);
  return contacts[index - 1]?.startsWith(letter) ? [] : [{ index, label: letter }];
});

export default function VirtualListGroups() {
  return (
    <VirtualList
      items={contacts}
      getKey={(contact) => contact}
      groups={groups}
      estimate={40}
      label="Contacts"
      className="h-80 w-full max-w-sm rounded-lg border border-border"
    >
      {(contact) => <p className="truncate px-3 py-2.5 text-sm">{contact}</p>}
    </VirtualList>
  );
}
