import { cn } from "cn";
import { LightboxTrigger } from "glowyx-ui";
import { hang } from "@/components/hang";
import { ProjectPicture } from "@/components/project-picture";
import type { Picture, Project } from "@/content/projects";

export interface ProjectPicturesProps {
  rows: readonly Project["rows"][number][];
  /** How many pictures stand before them on the page. */
  from?: number;
  /** Whether the first is seen as soon as the page is open. */
  first?: boolean;
}

/** One picture has its words in the margin. Two hang side by side, each with its own below. A press opens them large. */
export function ProjectPictures({ rows, from = 0, first = false }: ProjectPicturesProps) {
  let index = from;
  const opener = (picture: Picture, sizes: string) => {
    const at = index++;
    return (
      <LightboxTrigger index={at} href={picture.src} className="block cursor-zoom-in">
        <ProjectPicture
          picture={picture}
          first={first && at === from}
          sizes={sizes}
          className="w-full"
        />
      </LightboxTrigger>
    );
  };
  return (
    <div className="grid gap-14 sm:gap-20">
      {rows.map((row) => {
        const [one, two] = row;
        return two ? (
          <div key={one.src} className={hang}>
            <div className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:col-start-2">
              {[one, two].map((picture, side) => (
                <figure key={picture.src} className={cn("self-start", side && "sm:mt-24")}>
                  {opener(picture, "(min-width: 90rem) 535px, (min-width: 40rem) 45vw, 94vw")}
                  {picture.caption && (
                    <figcaption className="note mt-3 text-pretty">{picture.caption}</figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        ) : (
          <figure key={one.src} className={hang}>
            <div className="lg:col-start-2">
              {opener(one, "(min-width: 90rem) 1100px, (min-width: 64rem) 76vw, 94vw")}
            </div>
            {one.caption && (
              <figcaption className="note text-pretty lg:col-start-1 lg:row-start-1 lg:self-end">
                {one.caption}
              </figcaption>
            )}
          </figure>
        );
      })}
    </div>
  );
}
