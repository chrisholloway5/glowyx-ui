import { AnimatedUnderline } from "glowyx-ui";

const pages = ["Bread", "Classes", "Opening hours", "Find us"];

export default function AnimatedUnderlineMenu() {
  return (
    <nav aria-label="Bakery">
      <ul className="flex flex-wrap gap-x-2 font-medium">
        {pages.map((page, i) => (
          <li key={page}>
            <a
              href={`#${page.toLowerCase().replaceAll(" ", "-")}`}
              aria-current={i === 1 ? "page" : undefined}
              className="inline-block rounded-md px-3 py-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <AnimatedUnderline variant="through" thickness="medium" active={i === 1}>
                {page}
              </AnimatedUnderline>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
