import { ImageTrail } from "glowyx-ui";

const notes = [
  { word: "Hygge", from: "Danish" },
  { word: "Saudade", from: "Portuguese" },
  { word: "Komorebi", from: "Japanese" },
  { word: "Waldeinsamkeit", from: "German" },
  { word: "Sobremesa", from: "Spanish" },
];

export default function ImageTrailCards() {
  return (
    <ImageTrail
      items={notes.map(({ word, from }) => (
        <div
          key={word}
          className="rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-md"
        >
          <p className="wrap-anywhere font-medium text-sm">{word}</p>
          <p className="text-muted-foreground text-xs">{from}</p>
        </div>
      ))}
      size={150}
      life={1.4}
      className="grid min-h-80 w-full place-items-center rounded-xl border border-border p-6 text-center"
    >
      <h4 className="max-w-sm rounded-xl bg-background p-4 font-semibold text-2xl tracking-tight">
        Words that need a whole sentence in English
      </h4>
    </ImageTrail>
  );
}
