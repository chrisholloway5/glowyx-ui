import { WeightText } from "glowyx-ui";

const pages = ["Boats", "Harbours", "Tide tables", "Contact"];

export default function WeightTextMenu() {
  return (
    <nav aria-label="Sailing club">
      <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-2xl">
        {pages.map((page) => (
          <li key={page}>
            <a
              href={`#${page.toLowerCase().replace(" ", "-")}`}
              className="rounded-md focus-visible:outline-3 focus-visible:outline-ring focus-visible:outline-offset-4"
            >
              <WeightText>{page}</WeightText>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
