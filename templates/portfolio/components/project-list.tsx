import { PreviewList, PreviewListItem } from "glowyx-ui";
import { ProjectPicture } from "@/components/project-picture";
import { projects } from "@/content/projects";
import { pageOf } from "@/content/site";

/** All works as plain lines. The picture of the one that somebody is at comes to the pointer, or to the line with the keys. */
export function ProjectList() {
  return (
    <PreviewList size="lg" ratio={1} width={320} className="border-border border-t">
      {projects.map((project) => (
        <PreviewListItem
          key={project.id}
          href={pageOf(project).href}
          preview={<ProjectPicture picture={{ ...project.cover, alt: "" }} sizes="320px" />}
        >
          <span className="font-(family-name:--font-heading) font-semibold tracking-tight">
            {project.title}
          </span>
          <span className="note">
            {project.what}, {project.year}
          </span>
        </PreviewListItem>
      ))}
    </PreviewList>
  );
}
