import { cn } from "cn";
import type { CSSProperties, ReactNode } from "react";
import type { Person } from "@/lib/people";
import { pictureOf } from "@/lib/pictures";
import { PER_CM } from "./somebody";

/** As many as have room beside each other. */
const MOST = 9;

/**
 * The people of the office on a stair of their own, each on a step as wide as they are, and the title in the air
 * above. An ornament: names and work of each stand further down, and on a wide page here too.
 */
export function PeopleStair({
  people,
  children,
}: {
  people: readonly Person[];
  children: ReactNode;
}) {
  const all = people.filter((person) => person.cut).slice(0, MOST);
  return (
    <div className="people-stair" style={{ "--count": all.length } as CSSProperties}>
      <div className="people-stair-title">{children}</div>
      <div aria-hidden="true" className="people-stair-steps">
        {all.map(({ id, cut = "", firstName, role }, at) => {
          const { src, width, height } = pictureOf(cut);
          return (
            <div key={id} style={{ "--at": at } as CSSProperties}>
              {/* biome-ignore lint/performance/noImgElement: a site of files has no server that makes others from it */}
              <img
                src={src}
                alt=""
                width={width}
                height={height}
                className="h-auto max-w-none"
                style={{ width: `calc(${width / PER_CM} * var(--cm))` }}
              />
              <p className={cn("max-lg:hidden", "wrap-anywhere text-sm/5")}>
                <strong className="block font-semibold">{firstName}</strong>
                {role}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
