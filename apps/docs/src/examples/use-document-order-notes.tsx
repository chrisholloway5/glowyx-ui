"use client";

import { DocumentOrder, useDocumentOrder, useOrderLookup } from "glowyx-ui";

function Note({ text }: { text: string }) {
  const { ref, index, id } = useDocumentOrder({ kind: "note", data: text });
  return (
    <sup ref={ref} id={`${id}-mark`}>
      <a href={`#${id}`} aria-label={`Note ${index + 1}`} className="px-1 text-primary">
        {index + 1}
      </a>
    </sup>
  );
}

function Notes() {
  const { items } = useOrderLookup<string>("note");
  return (
    <ol className="mt-4 list-decimal space-y-1 border-border border-t ps-5 pt-3 text-muted-foreground">
      {items.map(({ id, data }) => (
        <li key={id} id={id}>
          {data}
        </li>
      ))}
    </ol>
  );
}

export default function UseDocumentOrderNotes() {
  return (
    <DocumentOrder>
      <div className="max-w-md text-sm leading-6">
        <p>
          The mill ground rye until 1911.
          <Note text="The last sack is in the town museum." /> Its wheel turned with the stream, not
          under it,
          <Note text="A breastshot wheel, four metres across." /> which kept it going through dry
          summers.
        </p>
        <Notes />
      </div>
    </DocumentOrder>
  );
}
