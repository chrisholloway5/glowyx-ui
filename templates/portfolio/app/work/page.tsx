import { Hang } from "@/components/hang";
import { Works } from "@/components/works";
import { kinds, projects } from "@/content/projects";
import { pages } from "@/content/site";
import { words } from "@/content/words";
import { metadataOf } from "@/lib/metadata";
import { wallWorkOf } from "@/lib/works";

export const metadata = metadataOf(pages.work);

const years = projects.map(({ year }) => year);

export default function Work() {
  return (
    <Hang
      margin={
        <div className="lg:pt-3">
          <h1 className="font-semibold text-lg tracking-tight">{pages.work.title}</h1>
          <p className="note mt-1">
            {words.works(projects.length)}, {words.years(Math.min(...years), Math.max(...years))}
          </p>
        </div>
      }
    >
      <Works works={projects.map(wallWorkOf)} kinds={kinds} />
    </Hang>
  );
}
