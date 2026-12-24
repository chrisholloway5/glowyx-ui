import { PlusToggleIcon, Toggle } from "glowyx-ui";

const films = ["The Long Harbour", "Two Winters", "A House by the Rails"];

export default function PlusToggleIconAdd() {
  return (
    <ul className="w-full max-w-sm divide-y divide-border rounded-lg border border-border bg-card text-card-foreground">
      {films.map((film, index) => (
        <li key={film} className="flex items-center justify-between gap-3 py-2 ps-4 pe-2">
          <span className="min-w-0 wrap-anywhere">{film}</span>
          <Toggle
            size="icon"
            aria-label={`${film}: on my list`}
            defaultPressed={index === 1}
            className="data-pressed:[&_svg]:text-primary"
          >
            <PlusToggleIcon to="check" size="md" />
          </Toggle>
        </li>
      ))}
    </ul>
  );
}
