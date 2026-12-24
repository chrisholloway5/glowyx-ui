import { Link } from "glowyx-ui";

const groups = [
  { title: "Product", pages: ["Prices", "Roadmap", "Changelog"] },
  { title: "Company", pages: ["About us", "Jobs", "Contact"] },
];

export default function LinkList() {
  return (
    <footer className="flex flex-wrap gap-x-16 gap-y-8 text-sm">
      {groups.map(({ title, pages }) => (
        <div key={title}>
          <h3 className="mb-2 font-medium">{title}</h3>
          <ul>
            {pages.map((page) => (
              <li key={page}>
                <Link
                  href={`#${page.toLowerCase().replaceAll(" ", "-")}`}
                  variant="quiet"
                  tone="muted"
                  standalone
                >
                  {page}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </footer>
  );
}
