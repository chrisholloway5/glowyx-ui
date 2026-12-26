import { Hang } from "@/components/hang";
import { Works } from "@/components/works";
import { kinds, projects } from "@/content/projects";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";
import { wallWorkOf } from "@/lib/works";

export const metadata = metadataOf(pages.work);

/** "2023 to 2026" */
function years() {
  const all = projects.map(({ year }) => year);
  const [first, last] = [Math.min(...all), Math.max(...all)];
  return first === last ? `${first}` : `${first} to ${last}`;
}

export default function Work() {
  return (
    <Hang
      margin={
        <div className="lg:pt-3">
          <h1 className="font-semibold text-lg tracking-tight">{pages.work.title}</h1>
          <p className="note mt-1">
            {projects.length} {projects.length === 1 ? "work" : "works"}, {years()}
          </p>
        </div>
      }
    >
      <Works works={projects.map(wallWorkOf)} kinds={kinds} />
    </Hang>
  );
}
