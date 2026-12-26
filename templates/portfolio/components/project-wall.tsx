import { cn } from "cn";
import { LinkArea, LinkOverlay } from "glowyx-ui";
import type { Ref } from "react";
import { ProjectPicture } from "@/components/project-picture";
import type { WallWork } from "@/lib/works";

/** Where a picture hangs, by its place on the wall: each at a height and a width of its own. After six it begins anew. */
const places = [
  { box: "sm:col-span-5", share: 5 },
  { box: "sm:col-span-6 sm:col-start-7 sm:mt-32", share: 6 },
  { box: "sm:col-span-7", share: 7 },
  { box: "sm:col-span-4 sm:col-start-9 sm:mt-48", share: 4 },
  { box: "sm:col-span-4 sm:col-start-2", share: 4 },
  { box: "sm:col-span-6 sm:col-start-7 sm:mt-20", share: 6 },
] as const;

export interface ProjectWallProps {
  works: readonly WallWork[];
  /** The level of the works' titles. */
  headingLevel?: 2 | 3;
  ref?: Ref<HTMLUListElement>;
  /** Whether the first pictures are seen as soon as the page is open. */
  first?: boolean;
}

/** Works side by side, as pictures of different heights hang on a wall. Each is one link. */
export function ProjectWall({ works, headingLevel = 2, ref, first = false }: ProjectWallProps) {
  const Title = `h${headingLevel}` as "h2";
  return (
    <ul ref={ref} className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-12 sm:gap-y-20">
      {works.map((work, at) => {
        const { box, share } = places[at % places.length] ?? places[0];
        return (
          <LinkArea
            key={work.id}
            render={<li />}
            data-motion-key={work.id}
            className={cn("group min-w-0 self-start", box)}
          >
            <ProjectPicture
              picture={work.cover}
              first={first && at === 0}
              sizes={`(min-width: 90rem) ${Math.round((share / 12) * 1100)}px, (min-width: 64rem) ${Math.round((share / 12) * 76)}vw, (min-width: 40rem) ${Math.round((share / 12) * 94)}vw, 94vw`}
              className="w-full"
            />
            <div className="mt-4 grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline">
              <span className="note">{work.number}</span>
              <div>
                <Title className="font-semibold text-xl leading-snug tracking-tight">
                  <LinkOverlay
                    href={work.href}
                    tone="default"
                    variant="plain"
                    className="decoration-2 decoration-primary underline-offset-4 group-hover:underline"
                  >
                    {work.title}
                  </LinkOverlay>
                </Title>
                <p className="mt-1 text-muted-foreground">
                  {work.what}, {work.year}
                </p>
              </div>
            </div>
          </LinkArea>
        );
      })}
    </ul>
  );
}
