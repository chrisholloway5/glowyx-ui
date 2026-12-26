import { Link, Status } from "glowyx-ui";
import type { Metadata } from "next";
import { Hang } from "@/components/hang";
import { NoteList } from "@/components/note-list";
import { ProjectList } from "@/components/project-list";
import { ProjectWall } from "@/components/project-wall";
import { hung, sentence } from "@/content/home";
import { projects } from "@/content/projects";
import { pages, site } from "@/content/site";
import { words } from "@/content/words";
import { metadataOf } from "@/lib/metadata";
import { newest } from "@/lib/notes";
import { wallWorkOf } from "@/lib/works";

export const metadata: Metadata = {
  ...metadataOf(pages.home),
  title: { absolute: pages.home.title },
};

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
        <h1 className="display text-[clamp(2.375rem,1.2rem+4.7vw,5.75rem)]">{sentence}</h1>
      </Hang>

      <Hang spacing="sm" margin={<h2 className="note lg:pt-1">{words.lately}</h2>}>
        <ProjectWall works={projects.slice(0, hung).map(wallWorkOf)} headingLevel={3} first />
      </Hang>

      <Hang margin={<h2 className="note lg:pt-8">{words.allWorks}</h2>}>
        <ProjectList />
      </Hang>

      {newest.length > 0 && (
        <Hang margin={<h2 className="note lg:pt-7">{pages.notes.title}</h2>}>
          <NoteList most={2} headingLevel={3} />
          <p className="mt-6">
            <Link href={pages.notes.href} standalone>
              {words.allNotes}
            </Link>
          </p>
        </Hang>
      )}
    </>
  );
}
