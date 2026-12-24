import { ThemeIcon } from "glowyx-ui";

export default function ThemeIconStates() {
  return (
    <ul className="flex flex-wrap gap-3 text-sm">
      {(["light", "dark", "system"] as const).map((theme) => (
        <li
          key={theme}
          className="flex w-24 flex-col items-center gap-3 rounded-lg border border-border bg-card p-4 capitalize"
        >
          <ThemeIcon theme={theme} size="lg" />
          {theme}
        </li>
      ))}
    </ul>
  );
}
