import { HoverHighlight, HoverHighlightItem } from "glowyx-ui";

const pages = ["Overview", "Projects", "Team", "Billing"];

export default function HoverHighlightNavigation() {
  return (
    <HoverHighlight value="Projects">
      <nav aria-label="Workspace">
        <ul className="flex flex-wrap gap-1">
          {pages.map((page) => (
            <li key={page}>
              <HoverHighlightItem
                value={page}
                render={
                  <a
                    href={`#${page.toLowerCase()}`}
                    aria-current={page === "Projects" ? "page" : undefined}
                    className="block rounded-lg px-3 py-2 font-medium text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
                  >
                    {page}
                  </a>
                }
              />
            </li>
          ))}
        </ul>
      </nav>
    </HoverHighlight>
  );
}
