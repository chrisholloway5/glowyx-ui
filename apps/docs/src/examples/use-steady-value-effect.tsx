"use client";

import { Field, FieldLabel, Input, useSteadyValue } from "glowyx-ui";
import { useEffect, useState } from "react";

const books = [
  "Gardening at night",
  "The long road north",
  "Bread for beginners",
  "North sea birds",
];

export default function UseSteadyValueEffect() {
  const [text, setText] = useState("");
  const [found, setFound] = useState(books);
  // Spaces and capitals make no new question, so no new search.
  const question = useSteadyValue({ words: text.toLowerCase().split(" ").filter(Boolean) });

  useEffect(() => {
    setFound(books.filter((book) => question.words.every((w) => book.toLowerCase().includes(w))));
  }, [question]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Field>
        <FieldLabel>Find a book</FieldLabel>
        <Input value={text} onChange={(event) => setText(event.target.value)} />
      </Field>
      <ul className="flex flex-col gap-1 text-sm">
        {found.map((book) => (
          <li key={book}>{book}</li>
        ))}
      </ul>
    </div>
  );
}
