import { ScrambleText } from "glowyx-ui";

const pages = ["Work", "Studio", "Journal", "Contact"];

export default function ScrambleTextMenu() {
  return (
    <nav aria-label="Pages" className="w-full max-w-56">
      <ul className="divide-y divide-border border-border border-y font-mono">
        {pages.map((page) => (
          <li key={page}>
            <a
              href="#pages"
              className="block py-3 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {/* It answers to the whole row, and to the Tab key as well. */}
              <ScrambleText trigger="hover">{page}</ScrambleText>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
