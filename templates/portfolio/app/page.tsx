import { Link, Status } from "glowyx-ui";
import type { Metadata } from "next";
import { Hang } from "@/components/hang";
import { NoteList } from "@/components/note-list";
import { ProjectList } from "@/components/project-list";
import { ProjectWall } from "@/components/project-wall";
import { type Kind, kinds, projects } from "@/content/projects";
import { pages, site, workOf } from "@/content/site";
import { metadataOf } from "@/lib/metadata";
import { wallWorkOf } from "@/lib/works";

export const metadata: Metadata = {
  ...metadataOf(pages.home),
  title: { absolute: pages.home.title },
};

/** How many works hang on this page. All of them stand in the list below. */
const HUNG = 4;

/** A word of the large sentence, which leads to the works of that kind. */
const kind = (id: Kind) => (
  <Link
    href={workOf(id)}
    tone="default"
    className="decoration-[0.07em] decoration-primary underline-offset-[0.14em] hover:text-primary"
  >
    {kinds[id].toLowerCase()}
  </Link>
);

export default function Home() {
  return (
    <>
      <Hang
        margin={
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 lg:block lg:space-y-2 lg:pt-3">
            <p className="note">
              {site.trade}, {site.place}
            </p>
            <Status tone="success" className="text-sm">
              {site.free}
            </Status>
          </div>
        }
      >
        <h1 className="display text-[clamp(2.375rem,1.2rem+5.1vw,6.25rem)]">
          I draw {kind("posters")}, {kind("books")}, {kind("signs")} and {kind("maps")} for people
          who are on their way.
        </h1>
      </Hang>

      <Hang spacing="sm" margin={<h2 className="note lg:pt-1">Lately</h2>}>
        <ProjectWall works={projects.slice(0, HUNG).map(wallWorkOf)} headingLevel={3} first />
      </Hang>

      <Hang margin={<h2 className="note lg:pt-8">All works</h2>}>
        <ProjectList />
      </Hang>

      <Hang margin={<h2 className="note lg:pt-7">Notes</h2>}>
        <NoteList most={2} headingLevel={3} />
        <p className="mt-6">
          <Link href={pages.notes.href} standalone>
            All notes
          </Link>
        </p>
      </Hang>
    </>
  );
}
