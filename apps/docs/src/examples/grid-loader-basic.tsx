import { GridLoader } from "glowyx-ui";

const patterns = ["diagonal", "spiral", "center", "rows", "snake", "shuffle"] as const;

export default function GridLoaderBasic() {
  return (
    <ul className="grid grid-cols-2 gap-x-12 gap-y-8 text-sm sm:grid-cols-3">
      {patterns.map((pattern) => (
        <li key={pattern} className="flex flex-col items-center gap-3">
          <GridLoader pattern={pattern} size="lg" decorative />
          <code>{pattern}</code>
        </li>
      ))}
    </ul>
  );
}
