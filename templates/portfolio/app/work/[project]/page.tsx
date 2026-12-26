import { DescriptionList, LinkArea, LinkOverlay, Section } from "glowyx-ui";
import { notFound } from "next/navigation";
import { Hang } from "@/components/hang";
import { LargePictures } from "@/components/large-pictures";
import { ProjectPicture } from "@/components/project-picture";
import { ProjectPictures } from "@/components/project-pictures";
import { kinds, projects } from "@/content/projects";
import { pageOf } from "@/content/site";
import { words } from "@/content/words";
import { metadataOf } from "@/lib/metadata";
import { wallWorkOf } from "@/lib/works";

interface Props {
  params: Promise<{ project: string }>;
}

/** An address that isn't in the list is a wrong one. */
export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ id }) => ({ project: id }));

async function find({ params }: Props) {
  const { project: id } = await params;
  const at = projects.findIndex((project) => project.id === id);
  const project = projects[at];
  if (!project) notFound();
  return { project, next: projects[(at + 1) % projects.length] ?? project };
}

export async function generateMetadata(props: Props) {
  const { project } = await find(props);
  return metadataOf(pageOf(project));
}

export default async function ProjectPage(props: Props) {
  const { project, next } = await find(props);
  const [opening, ...others] = project.rows;
  const items = project.rows.flat().map(({ src, srcSet, width, height, alt, caption }) => ({
    ...{ src, width, height, alt, caption },
    ...(srcSet && { srcSet }),
  }));

  return (
    <LargePictures items={items} label={words.picturesOf(project.title)}>
      <Hang
        margin={
          <p className="note lg:pt-4">
            {wallWorkOf(project).number}
            <br />
            {project.kinds.map((kind) => kinds[kind]).join(", ")}
            <br />
            {project.year}
          </p>
        }
      >
        <h1 className="display text-[clamp(2.75rem,7.8vw-0.6rem,6.75rem)]">{project.title}</h1>
        <p className="mt-5 max-w-[38rem] text-pretty text-lg sm:text-xl">{project.description}</p>
      </Hang>

      <Section width="xl" spacing="sm">
        <ProjectPictures rows={[opening]} first />
      </Section>

      <Hang margin={<DescriptionList size="sm" items={project.facts} className="max-lg:mb-10" />}>
        <div className="grid max-w-[42rem] gap-10">
          {project.parts.map(({ title, text }) => (
            <div key={title}>
              <h2 className="title text-2xl">{title}</h2>
              <p className="mt-3 text-pretty text-lg leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </Hang>

      {others.length > 0 && (
        <Section width="xl" spacing="sm">
          <ProjectPictures rows={others} from={opening.length} />
        </Section>
      )}

      {next !== project && (
        <Hang margin={<p className="note lg:pt-4">{words.next}</p>}>
          <LinkArea className="group grid items-start gap-x-10 gap-y-6 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <div>
              <h2 className="display text-[clamp(2.25rem,1.3rem+4.2vw,5rem)]">
                <LinkOverlay
                  href={pageOf(next).href}
                  tone="default"
                  variant="plain"
                  className="decoration-[0.07em] decoration-primary underline-offset-[0.14em] group-hover:underline"
                >
                  {next.title}
                </LinkOverlay>
              </h2>
              <p className="mt-3 text-muted-foreground">
                {next.what}, {next.year}
              </p>
            </div>
            <ProjectPicture
              picture={{ ...next.cover, alt: "" }}
              sizes="14rem"
              className="w-56 max-w-full"
            />
          </LinkArea>
        </Hang>
      )}
    </LargePictures>
  );
}
