import { pageOfProject } from "@/content/site";
import { pictureOf } from "@/lib/pictures";
import type { Project } from "@/lib/projects";
import type { Project as Card } from "./features-projects/features-projects-data";
import { Picture } from "./picture";

/** Projects as the section with their pictures wants them. */
export const cardsOf = (projects: readonly Project[]): Card[] =>
  projects.map((project, at) => {
    const { width, height } = pictureOf(project.picture.file);
    return {
      name: project.name,
      what: project.what,
      kind: project.kind,
      year: project.year,
      place: project.place,
      href: pageOfProject(project).href,
      ratio: width / height,
      picture: (
        <Picture
          file={project.picture.file}
          alt={project.picture.alt}
          sizes="(min-width: 72rem) 35rem, (min-width: 42rem) 46vw, 92vw"
          isFirst={at === 0}
        />
      ),
    };
  });
