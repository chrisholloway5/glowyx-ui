/**
 * What the screens of Loomferry have in common, the made-up product of the template Software Product: its
 * window, its people and the few things that come back on every screen. All of it is glowyx-ui.
 */
import { cn } from "cn";
import {
  Avatar,
  AvatarGroup,
  Button,
  Heading,
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  SampleLogo,
  SamplePortrait,
} from "glowyx-ui";
import {
  CalendarDaysIcon,
  ChartColumnIcon,
  ListChecksIcon,
  type LucideIcon,
  PackageIcon,
  SquareKanbanIcon,
  TableIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { ReactNode } from "react";

/** The evening that all screens are about. On each of them its numbers have to agree. */
export const event = { name: "Open house", day: "Friday, October 16", guests: 200 };

/** Its crew: the first names of the library's sample people, each with one of its drawn portraits. */
const portraits = {
  Ada: 1,
  Bo: 8,
  Elena: 9,
  Hemi: 2,
  Kwabena: 4,
  Layla: 3,
  Linh: 7,
  Tendai: 6,
} as const;
export type Person = keyof typeof portraits;

export function Face({ of, size = "sm" }: { of: Person; size?: "sm" | "md" | "lg" }) {
  return (
    <Avatar size={size} aria-hidden="true" className={cn(size === "sm" && "size-6")}>
      <SamplePortrait seed={portraits[of]} crop="head" className="size-full" />
    </Avatar>
  );
}

/** Where a name would stand, had somebody taken the job. */
export const Nobody = ({ className }: { className?: string }) => (
  <span
    className={cn(
      "grid size-6 place-items-center rounded-full border border-muted-foreground/60 border-dashed text-muted-foreground text-xs",
      className,
    )}
  >
    ?
  </span>
);

const pages = {
  Board: SquareKanbanIcon,
  Calendar: CalendarDaysIcon,
  Checklists: ListChecksIcon,
  Places: TableIcon,
  Things: PackageIcon,
  People: UsersRoundIcon,
  Reports: ChartColumnIcon,
} satisfies Record<string, LucideIcon>;

export interface WindowProps {
  /** The page that is open. */
  page: keyof typeof pages;
  title: string;
  /** A line below the title. */
  about?: string;
  /** What stands at the end of the title's row. */
  aside?: ReactNode;
  /** Only what is on the page, for a phone. */
  narrow: boolean;
  className?: string;
  children: ReactNode;
}

/** The whole window with its menu, or on a phone the page alone. */
export function AppWindow({ page, title, about, aside, narrow, className, children }: WindowProps) {
  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      {!narrow && (
        <nav className="flex w-37 shrink-0 flex-col gap-5 border-border border-e bg-muted/50 px-2.5 py-4">
          <SampleLogo name="Loomferry" mark={12} size="sm" className="px-2" />
          <NavList label="Pages" size="sm">
            {Object.entries(pages).map(([name, Icon]) => (
              <NavListItem key={name}>
                <NavListLink href="#" current={name === page}>
                  <NavListIcon>
                    <Icon />
                  </NavListIcon>
                  {name}
                </NavListLink>
              </NavListItem>
            ))}
          </NavList>
          <span className="mt-auto flex items-center gap-2 px-2 font-medium text-xs">
            <Face of="Ada" />
            Ada
          </span>
        </nav>
      )}
      <div className={cn("flex min-w-0 flex-1 flex-col", narrow ? "px-4 pt-3.5" : "px-5 pt-4")}>
        <header className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Heading
              level={1}
              size={narrow ? "title-sm" : "title-md"}
              className="whitespace-nowrap"
            >
              {title}
            </Heading>
            {about && (
              <p className="whitespace-nowrap text-muted-foreground text-xs leading-5">{about}</p>
            )}
          </div>
          {aside}
        </header>
        <div className={cn("min-h-0 flex-1", narrow ? "mt-3" : "mt-4", className)}>{children}</div>
      </div>
    </div>
  );
}

/** Who plans this evening, and the way to a new job. */
export const Crew = ({ action }: { action: string }) => (
  <div className="flex shrink-0 items-center gap-3">
    <AvatarGroup label="Crew" size="sm">
      <Face of="Ada" />
      <Face of="Kwabena" />
      <Face of="Linh" />
      <Face of="Tendai" />
    </AvatarGroup>
    <Button size="sm">{action}</Button>
  </div>
);
