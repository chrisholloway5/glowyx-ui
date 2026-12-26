"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  addressField,
  ChoiceChip,
  ChoiceChips,
  SectionItemTitle,
  useAddressState,
  useAnnounce,
} from "glowyx-ui";
import type { CSSProperties, ReactNode } from "react";
import {
  labels as ourLabels,
  projects as ourProjects,
  type Project,
} from "./features-projects-data";

/** `?kind=Gardens`: a link can lead to one kind of work, and a page that is loaded again keeps it. */
const fields = { kind: addressField.text() };

/** In widths of a column: how much lower the second one begins, and the words below a picture. */
const LOWER = 0.16;
const WORDS = 0.3;

/**
 * Each project goes into the column that ends higher. So its top is never above the one before it, and the
 * eye, the Tab key and a screen reader go through them in the same order.
 */
function columnsOf(projects: readonly Project[]): ("start" | "end")[] {
  let start = 0;
  let end = LOWER;
  return projects.map(({ ratio = 4 / 3 }) => {
    const height = 1 / ratio + WORDS;
    if (start <= end) {
      start += height;
      return "start";
    }
    end += height;
    return "end";
  });
}

function Name({ name, href }: { name: string; href: string | undefined }) {
  return (
    <SectionItemTitle>
      {href ? (
        <a
          href={href}
          // The whole entry can be pressed.
          className="underline-offset-4 after:absolute after:inset-0 after:rounded-xl after:outline-offset-4 focus-visible:outline-hidden focus-visible:after:outline-(length:--glowyx-ring-width,3px) focus-visible:after:outline-ring group-hover/project:underline"
        >
          {name}
        </a>
      ) : (
        name
      )}
    </SectionItemTitle>
  );
}

function Picture({ project, className }: { project: Project; className: string }) {
  return (
    <div className={cn("overflow-hidden bg-muted *:size-full *:object-cover", className)}>
      {project.picture}
    </div>
  );
}

interface TileProps {
  project: Project;
  column: "start" | "end";
  /** The first of the second column begins lower than the page. */
  isLower: boolean;
}

const Year = ({ year }: Pick<Project, "year">) => <time dateTime={String(year)}>{year}</time>;

/** A project as a large picture, in one of the two columns. */
function Tile({ project, column, isLower }: TileProps) {
  const { name, what, kind, year, href, ratio = 4 / 3 } = project;
  return (
    <li
      style={{ "--ratio": ratio } as CSSProperties}
      className={cn(
        "group/project relative mb-12 flex min-w-0 flex-col @2xl:mb-16 @2xl:w-[calc(50%-1rem)] @5xl:w-[calc(50%-1.75rem)]",
        // Two columns in the page's own order: neither a grid, whose rows would leave holes, nor CSS
        // columns, which go down the first one before they begin the second.
        column === "end" ? "@2xl:float-end @2xl:clear-end" : "@2xl:float-start @2xl:clear-start",
        isLower && "@5xl:mt-20",
      )}
    >
      {/* Beside the words the kind would leave them half a line on a phone. */}
      <div className="grid min-w-0 gap-x-6 gap-y-1.5 @2xl:grid-cols-[minmax(0,1fr)_fit-content(40%)] @2xl:items-baseline">
        <div className="min-w-0">
          <Name name={name} href={href} />
          {what && <p className="mt-1.5 text-pretty text-muted-foreground">{what}</p>}
        </div>
        <p className="wrap-anywhere flex min-w-0 flex-wrap gap-x-3 text-muted-foreground text-sm @2xl:block @2xl:text-end">
          <span className="@2xl:block">{kind}</span> <Year year={year} />
        </p>
      </div>
      <Picture project={project} className="order-first mb-4 aspect-(--ratio) rounded-xl" />
    </li>
  );
}

/** A project as a line with a small picture. */
function Line({ project }: { project: Project }) {
  const { name, what, kind, year, place, href } = project;
  return (
    <li className="group/project relative grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1 border-border border-t py-4 @2xl:grid-cols-[6rem_minmax(0,1fr)_minmax(0,8rem)_minmax(0,6rem)_auto] @2xl:gap-x-8">
      <div className="min-w-0">
        <Name name={name} href={href} />
        {what && (
          <p className="mt-0.5 text-pretty text-muted-foreground text-sm @max-2xl:hidden">{what}</p>
        )}
      </div>
      <Picture
        project={project}
        className="order-first aspect-4/3 self-start rounded-md @max-2xl:row-span-2"
      />
      <p className="col-start-2 flex min-w-0 flex-wrap gap-x-3 text-muted-foreground text-sm @2xl:contents">
        <span>{kind}</span>
        <span>{place}</span>
        <Year year={year} />
      </p>
    </li>
  );
}

export interface FeaturesProjectsListProps {
  look: "pictures" | "list";
  /** Your own. The default ones aren't sent by the server, or the page would hold all of them twice. */
  projects: readonly Project[] | undefined;
  filter: boolean;
  search: AddressSearch | undefined;
  labels: Partial<typeof ourLabels> | undefined;
  /** The heading, which shares its line with the chips. */
  children: ReactNode;
}

/** The projects with their chips: the part of the section that runs in the browser. */
export function FeaturesProjectsList({
  look,
  projects = ourProjects,
  filter,
  search,
  labels: ownLabels,
  children,
}: FeaturesProjectsListProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [{ kind: asked }, setAddress] = useAddressState(fields, { initial: search });
  const { announce, region } = useAnnounce();

  const kinds = [...new Set(projects.map(({ kind }) => kind))];
  const hasChips = filter && kinds.length > 1;
  // An address may name a kind that there is no more.
  const kind = hasChips && kinds.includes(asked) ? asked : "";
  const found = kind ? projects.filter((project) => project.kind === kind) : projects;
  const columns = columnsOf(found);
  const count = (each: string) => projects.filter((project) => project.kind === each).length;

  return (
    <>
      <div className="mb-10 grid grid-cols-1 gap-x-16 gap-y-8 @2xl:mb-14 @5xl:grid-cols-[minmax(0,1fr)_fit-content(55%)] @5xl:items-end">
        {children}
        {hasChips && (
          <ChoiceChips
            aria-label={labels.kinds}
            overflow="scroll"
            value={kind}
            onValueChange={(value) => {
              const next = value ?? "";
              setAddress({ kind: next });
              announce(labels.found(next ? count(next) : projects.length, next || labels.all));
            }}
            // Without scripts they could do nothing, and everything is there.
            className="min-w-0 noscript:hidden"
          >
            <ChoiceChip value="">{labels.all}</ChoiceChip>
            {kinds.map((each) => (
              <ChoiceChip key={each} value={each}>
                {each}
              </ChoiceChip>
            ))}
          </ChoiceChips>
        )}
        {region}
      </div>
      <ul
        className={cn(
          "m-0 list-none p-0",
          // One project is lower than eight. The page must not get so short that the chips move.
          kind && "min-h-[70svh]",
          look === "pictures" ? "-mb-12 flow-root @2xl:-mb-16" : "border-border border-b",
        )}
      >
        {found.map((project, index) =>
          look === "pictures" ? (
            <Tile
              key={`${project.href} ${project.name}`}
              project={project}
              column={columns[index] ?? "start"}
              isLower={index === columns.indexOf("end")}
            />
          ) : (
            <Line key={`${project.href} ${project.name}`} project={project} />
          ),
        )}
      </ul>
    </>
  );
}
