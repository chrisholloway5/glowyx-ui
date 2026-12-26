"use client";

import {
  addressField,
  Toggle,
  ToggleGroup,
  useAddressState,
  useAnnounce,
  useLayoutMotion,
} from "glowyx-ui";
import { useRef } from "react";
import { ProjectWall } from "@/components/project-wall";
import type { Kind } from "@/content/projects";
import { words } from "@/content/words";
import type { WallWork } from "@/lib/works";

export interface WorksProps {
  /** All of them, the newest first. */
  works: readonly WallWork[];
  /** What there is to choose from: the word of the address, and the one that people read. */
  kinds: Readonly<Record<Kind, string>>;
}

/** The large words are the filter. The kind stands in the address, so that a link leads to the posters, and Back undoes a choice. */
export function Works({ works, kinds }: WorksProps) {
  const all = Object.keys(kinds) as Kind[];
  const [{ kind }, setState] = useAddressState(
    { kind: addressField.choice(all, null) },
    { history: "push" },
  );
  const wall = useRef<HTMLUListElement>(null);
  const before = useLayoutMotion(wall, { duration: 500 });
  const { announce, region } = useAnnounce();
  const worksOf = (one: Kind | null) =>
    one ? works.filter((work) => work.kinds.includes(one)) : works;

  function choose(next: Kind | null) {
    if (next === kind) return;
    before();
    setState({ kind: next });
    announce(`${next ? kinds[next] : words.everything}: ${words.works(worksOf(next).length)}`);
  }

  return (
    <>
      <ToggleGroup
        aria-label={words.show}
        value={[kind ?? "all"]}
        onValueChange={([next]) => choose(all.find((one) => one === next) ?? null)}
        className="-mx-2 flex flex-wrap gap-x-3 gap-y-1 noscript:hidden sm:gap-x-4"
      >
        {(["all", ...all] as const).map((one) => (
          <Toggle
            key={one}
            value={one}
            className="group/kind display h-auto items-baseline gap-1.5 border-0 px-2 py-1 text-[clamp(1.75rem,1.1rem+2vw,3.5rem)] text-muted-foreground hover:bg-transparent! hover:text-foreground active:bg-transparent! data-pressed:bg-transparent! data-pressed:text-foreground"
          >
            <span className="decoration-[0.07em] decoration-primary underline-offset-[0.16em] group-data-pressed/kind:underline">
              {one === "all" ? words.everything : kinds[one]}
            </span>
            <span aria-hidden="true" className="note inline-block tracking-normal">
              {worksOf(one === "all" ? null : one).length}
            </span>
          </Toggle>
        ))}
      </ToggleGroup>
      {region}
      <div className="mt-12 sm:mt-16">
        <ProjectWall ref={wall} works={worksOf(kind)} first />
      </div>
    </>
  );
}
