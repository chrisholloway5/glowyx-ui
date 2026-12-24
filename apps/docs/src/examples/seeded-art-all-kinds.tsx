import { SeededArt } from "glowyx-ui";

const kinds = ["quilt", "facets", "bands", "rings", "maze", "hills", "confetti", "blobs"] as const;

export default function SeededArtAllKinds() {
  return (
    <ul className="grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
      {kinds.map((kind) => (
        <li key={kind} className="text-muted-foreground text-sm">
          <SeededArt seed="Sunday market" variant={kind} className="mb-2 rounded-lg" />
          {kind}
        </li>
      ))}
    </ul>
  );
}
