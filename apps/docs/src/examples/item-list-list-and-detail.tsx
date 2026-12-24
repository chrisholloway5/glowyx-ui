"use client";

import { Item, ItemContent, ItemDescription, ItemList, ItemMeta, ItemTitle } from "glowyx-ui";
import { useState } from "react";

const messages = [
  {
    id: "keys",
    from: "Ana Silva",
    at: "09:40",
    text: "The keys for the workshop are at the front desk. Please bring them back before six, because the evening class needs them.",
  },
  {
    id: "paint",
    from: "Ben Okafor",
    at: "Sunday",
    text: "The paint has arrived. There are two tins of white and one of blue, so we can start on the north wall.",
  },
  {
    id: "chairs",
    from: "Chloé Martin",
    at: "Thursday",
    text: "Twelve chairs are enough for the talk. I have put the others in the store room.",
  },
];

export default function ItemListListAndDetail() {
  const [open, setOpen] = useState("keys");
  const message = messages.find(({ id }) => id === open);
  return (
    <div className="grid w-full max-w-3xl gap-6 md:grid-cols-2">
      <ItemList
        variant="plain"
        aria-label="Messages"
        selectedValue={open}
        onSelectedValueChange={setOpen}
      >
        {messages.map(({ id, from, at, text }) => (
          <Item key={id} value={id}>
            <ItemContent>
              <ItemTitle>{from}</ItemTitle>
              <ItemDescription lines={2}>{text}</ItemDescription>
            </ItemContent>
            <ItemMeta>{at}</ItemMeta>
          </Item>
        ))}
      </ItemList>
      <section
        aria-live="polite"
        aria-label="Message"
        className="rounded-xl border border-border p-5"
      >
        <h3 className="font-semibold">{message?.from}</h3>
        <p className="mt-2 text-muted-foreground text-sm leading-relaxed">{message?.text}</p>
      </section>
    </div>
  );
}
