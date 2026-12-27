"use client";

import { cn } from "cn";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  formatRelativeTime,
  IconButton,
  initialsOf,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  useMediaQuery,
} from "glowyx-ui";
import { CheckIcon, EllipsisIcon } from "lucide-react";
import { createContext, Fragment, type ReactNode, useContext, useState } from "react";
import type { Member, MemberRole, labels as ourLabels } from "./settings-members-data";
import { type Reason, rolesFor, whyNoRemoval, whyNoRole } from "./settings-members-rules";

/** What every row needs, so that the columns of the table can stay the same. */
export interface People {
  me: Member | undefined;
  members: readonly Member[];
  /** How many own the workspace. */
  owners: number;
  roles: readonly MemberRole[];
  labels: typeof ourLabels;
  locale: string;
  timeZone: string;
  now: number;
  /** Those for whom an answer is on its way, with the role they are to get. */
  waiting: Readonly<Record<string, string | null>>;
  /** Why something didn't work, by the person's id. */
  problems: Readonly<Record<string, string>>;
  /** Whose new role was saved last. */
  savedId: string | undefined;
  setRole: (ids: readonly string[], role: string) => void;
  suspend: (ids: readonly string[], isSuspended: boolean) => void;
  /** Asks first. */
  remove: (ids: readonly string[]) => void;
  leave: () => void;
  open: (id: string) => void;
}

export const PeopleContext = createContext<People | null>(null);
export function usePeople(): People {
  const people = useContext(PeopleContext);
  if (!people) throw new Error("It must be inside SettingsMembers.");
  return people;
}

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";
const small = "wrap-anywhere h-auto max-w-full whitespace-normal";

/** Why it can't be done with them, in words, or `undefined`. */
export function reasonFor(
  reason: Reason | null,
  { keptBy }: Pick<Member, "keptBy">,
  labels: People["labels"],
) {
  if (reason === "kept") return labels.whyKeptBy(keptBy ?? "");
  if (reason === "last-owner") return labels.whyOnlyOwner;
  if (reason === "above") return labels.whyAbove;
  return reason ? labels.whyNoRight : undefined;
}

export function Picture({ name, image }: { name: string; image?: string | undefined }) {
  return (
    <Avatar aria-hidden="true" className="shrink-0">
      {image && <AvatarImage src={image} alt="" />}
      <AvatarFallback>{initialsOf(name)}</AvatarFallback>
    </Avatar>
  );
}

function Marks({ person }: { person: Member }) {
  const { me, labels } = usePeople();
  return (
    <>
      {person.id === me?.id && (
        <Badge variant="secondary" className={small}>
          {labels.you}
        </Badge>
      )}
      {person.status === "suspended" && (
        <Badge variant="outline" className={small}>
          {labels.suspended}
        </Badge>
      )}
    </>
  );
}

/** Breaks before the "@" or a dot, where there is little room, and not before the last letter. */
export function Email({ children }: { children: string }) {
  return children.split(/(?=[@.])/).map((part, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the parts of an address never change places
    <Fragment key={index}>
      {index > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}

/** The first cell. On a phone the role stands here too. */
export function PersonCell({ person }: { person: Member }) {
  const { roles, problems } = usePeople();
  return (
    <span className="wrap-anywhere flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 py-1 font-normal">
      <Picture {...person} />
      <span className="flex min-w-0 max-w-full flex-[1_1_8rem] flex-col items-start">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-medium">
          {person.name} <Marks person={person} />
        </span>
        <span className="text-muted-foreground">
          <Email>{person.email}</Email>
        </span>
        <span className="text-muted-foreground @2xl/members:hidden">
          {roles.find(({ id }) => id === person.role)?.name}
        </span>
        {problems[person.id] && (
          <span className="text-destructive text-xs @2xl/members:hidden">
            {problems[person.id]}
          </span>
        )}
      </span>
    </span>
  );
}

/** Their role, as something to choose where that is allowed. What went wrong stands right there. */
export function RoleCell({ person, className }: { person: Member; className?: string }) {
  const { me, owners, roles, labels, waiting, problems, savedId, setRole } = usePeople();
  const reason = whyNoRole(person, { me, owners, roles });
  const name = roles.find(({ id }) => id === person.role)?.name;
  const isWaiting = person.id in waiting;
  const problem = problems[person.id];
  const why =
    reason === "kept"
      ? labels.keptBy(person.keptBy ?? "")
      : reason &&
        { "last-owner": labels.onlyOwner, own: labels.own, above: labels.above }[reason as "own"];
  const options = rolesFor({ me, roles });
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      {reason ? (
        <>
          <span>{name}</span>
          {why && <span className="text-muted-foreground text-xs">{why}</span>}
        </>
      ) : (
        <div className="flex min-w-0 items-center gap-2">
          <Select
            items={options.map(({ id, name }) => ({ value: id, label: name }))}
            value={waiting[person.id] ?? person.role}
            readOnly={isWaiting}
            onValueChange={(next: string | null) => {
              if (next !== null && next !== person.role) setRole([person.id], next);
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label={labels.roleOf(person.name)}
              aria-busy={isWaiting || undefined}
              className="min-w-0 flex-1"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-w-72">
              {options.map(({ id, name, text }) => (
                <SelectItem key={id} value={id} label={name}>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span>{name}</span>
                    <span className="text-pretty text-muted-foreground text-xs">{text}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">
            {isWaiting ? (
              <Spinner className="size-4" />
            ) : (
              savedId === person.id && <CheckIcon className="size-4 text-success" />
            )}
          </span>
        </div>
      )}
      {problem && (
        // Of several at once it is said above them, and not twenty times.
        <p
          role={Object.keys(problems).length === 1 ? "alert" : undefined}
          className="wrap-anywhere text-destructive text-xs"
        >
          {problem}
        </p>
      )}
    </div>
  );
}

export function SecondStep({ isOn }: { isOn: boolean }) {
  const { labels } = usePeople();
  return (
    <Badge variant={isOn ? "secondary" : "outline"} className={small}>
      {isOn ? labels.secondStepOn : labels.secondStepOff}
    </Badge>
  );
}

export function LastActive({ at, isWhole }: { at: string | undefined; isWhole?: boolean }) {
  const { labels, locale, timeZone, now } = usePeople();
  if (!at) return labels.never;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short", timeZone });
  return (
    <time dateTime={at} suppressHydrationWarning>
      {isWhole ? day.format(new Date(at)) : formatRelativeTime(at, { now, locale, timeZone })}
    </time>
  );
}

interface EntryProps {
  /** Why it isn't possible. It then stands below the name, and nothing happens. */
  reason: string | undefined;
  isRed?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function Entry({ reason, isRed, onClick, children }: EntryProps) {
  return (
    <MenuItem
      variant={isRed && !reason ? "destructive" : "default"}
      disabled={reason !== undefined}
      onClick={onClick}
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <span>{children}</span>
        {reason && <span className="text-pretty text-xs">{reason}</span>}
      </span>
    </MenuItem>
  );
}

export function PersonMenu({ person }: { person: Member }) {
  const people = usePeople();
  const { me, labels } = people;
  const reason =
    reasonFor(whyNoRemoval(person, people), person, labels) ??
    (person.id in people.waiting ? labels.whyWaiting : undefined);
  const isSuspended = person.status === "suspended";
  const isMe = person.id === me?.id;
  return (
    <Menu>
      <MenuTrigger
        render={
          <IconButton variant="ghost" size="sm" label={labels.actionsFor(person.name)}>
            <EllipsisIcon />
          </IconButton>
        }
      />
      <MenuContent align="end" className="max-w-72">
        <MenuItem onClick={() => people.open(person.id)}>{labels.details}</MenuItem>
        {!isMe && (
          <Entry reason={reason} onClick={() => people.suspend([person.id], !isSuspended)}>
            {isSuspended ? labels.letBackIn : labels.suspend}
          </Entry>
        )}
        <MenuSeparator />
        <Entry
          reason={reason}
          isRed
          onClick={() => (isMe ? people.leave() : people.remove([person.id]))}
        >
          {isMe ? labels.leave : labels.remove}
        </Entry>
      </MenuContent>
    </Menu>
  );
}

interface PersonSheetProps {
  person: Member | undefined;
  isOpen: boolean;
  onClose: () => void;
  returnFocus: () => HTMLElement | null;
  /** The question that belongs to one of its buttons. */
  children: ReactNode;
}

/** Everything about one person, and all that the row offers: from below on a phone, else at the side. */
export function PersonSheet(props: PersonSheetProps) {
  const { isOpen, onClose, returnFocus, children } = props;
  const people = usePeople();
  // Whoever has just been removed stays in sight until the sheet is shut.
  const [last, setLast] = useState(props.person);
  if (props.person && props.person !== last) setLast(props.person);
  const person = props.person ?? last;
  const { me, labels, roles } = people;
  const isWide = useMediaQuery("(min-width: 48rem)");
  if (!person) return null;
  const reason = reasonFor(whyNoRemoval(person, people), person, labels);
  const isSuspended = person.status === "suspended";
  const isMe = person.id === me?.id;
  const secondStep = person.twoFactor ? labels.secondStepOn : labels.secondStepOff;
  const facts: [string, ReactNode][] = [
    [labels.state, isSuspended ? labels.suspended : labels.active],
    ...(person.twoFactor === undefined
      ? []
      : [[labels.secondStep, secondStep] as [string, string]]),
    [labels.lastActive, <LastActive key="active" at={person.lastActiveAt} isWhole />],
    ...(person.plans === undefined ? [] : [[labels.plans, person.plans] as [string, number]]),
  ];
  return (
    <Drawer
      side={isWide ? "right" : "bottom"}
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
    >
      <DrawerContent
        closeLabel={labels.close}
        finalFocus={() => returnFocus() ?? true}
        className="wrap-anywhere"
      >
        <DrawerHeader>
          <div className="flex min-w-0 items-center gap-3 pe-8">
            <Picture {...person} />
            <div className="flex min-w-0 flex-col items-start gap-0.5">
              <DrawerTitle>{person.name}</DrawerTitle>
              <DrawerDescription>
                <Email>{person.email}</Email>
              </DrawerDescription>
              <Marks person={person} />
            </div>
          </div>
        </DrawerHeader>
        <div className="flex min-w-0 flex-col gap-2 text-sm">
          <h3 className="font-medium">{labels.role}</h3>
          <RoleCell person={person} />
          <p className="text-pretty text-muted-foreground">
            {roles.find(({ id }) => id === person.role)?.text}
          </p>
        </div>
        <dl className="flex min-w-0 flex-col divide-y divide-border border-border border-y text-sm">
          {facts.map(([term, value]) => (
            <div
              key={term}
              className="flex min-w-0 flex-wrap justify-between gap-x-4 gap-y-1 py-2.5"
            >
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="min-w-0 tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {reason ? (
          <p className="text-pretty text-muted-foreground text-sm">{reason}</p>
        ) : (
          <div className="flex min-w-0 flex-wrap gap-2">
            {!isMe && (
              <Button
                variant="outline"
                size="sm"
                loading={person.id in people.waiting && people.waiting[person.id] === null}
                onClick={() => people.suspend([person.id], !isSuspended)}
                className={breaks}
              >
                {isSuspended ? labels.letBackIn : labels.suspend}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              loading={person.id in people.waiting}
              onClick={() => (isMe ? people.leave() : people.remove([person.id]))}
              className={cn(breaks, "text-destructive")}
            >
              {isMe ? labels.leave : labels.remove}
            </Button>
          </div>
        )}
        {children}
      </DrawerContent>
    </Drawer>
  );
}
