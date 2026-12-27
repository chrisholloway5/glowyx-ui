"use client";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  CharacterCount,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  formatBytes,
  IconButton,
  initialsOf,
  Meter,
  ShowMore,
  Textarea,
} from "glowyx-ui";
import {
  FileClockIcon,
  FileIcon,
  FileWarningIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  UserPlusIcon,
  XIcon,
} from "lucide-react";
import { type ReactNode, type RefObject, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Labels } from "./ai-projects-data";
import { useSaving } from "./ai-projects-dialogs";
import type { Person, Project, ProjectFile } from "./ai-projects-types";

/** So many files or people stand there before one asks for all. */
const FIRST = 8;
/** The button for all goes when it is pressed: on with the first one that is new. */
const focusNext = (list: HTMLElement | null) =>
  list?.querySelectorAll<HTMLElement>(":scope > li")[FIRST]?.focus();
/** An entry that takes the focus of a button that goes. */
const reachable =
  "rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

interface PartProps {
  heading?: RefObject<HTMLHeadingElement | null>;
  title: string;
  level: 2 | 3;
  /** The button beside the heading. */
  action?: ReactNode;
  children: ReactNode;
}

function Part({ heading, title, level, action, children }: PartProps) {
  const id = useId();
  const Heading = `h${level}` as "h2";
  return (
    <section aria-labelledby={id} className="min-w-0 border-border border-t pt-4">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <Heading
          id={id}
          ref={heading}
          tabIndex={-1}
          className="m-0 rounded-sm font-semibold text-base focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          {title}
        </Heading>
        {action}
      </div>
      {children}
    </section>
  );
}

export interface InstructionsCardProps {
  heading: RefObject<HTMLHeadingElement | null>;
  project: Project;
  max: number;
  /** Without it they can only be read. */
  onSave: ((instructions: string) => unknown) | undefined;
  /** Called when they weren't kept, and the form is closed by then. */
  onLate: () => void;
  level: 2 | 3;
  locale: string;
  timeZone: string;
  labels: Labels;
}

/** What the assistant is told before each question, to read and to change in its place. */
export function InstructionsCard({
  heading,
  project: { instructions, instructionsAt, chats },
  max,
  onSave,
  onLate,
  level,
  locale,
  timeZone,
  labels,
}: InstructionsCardProps) {
  const [isOpen, setOpen] = useState(false);
  const { isSaving, hasFailed, reset, save } = useSaving();
  const field = useRef<HTMLTextAreaElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const has = instructions.trim() !== "";
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone });

  const open = () => {
    flushSync(() => setOpen(true));
    const { current: box } = field;
    box?.focus();
    box?.setSelectionRange(box.value.length, box.value.length);
  };
  const close = () => {
    flushSync(() => {
      reset();
      setOpen(false);
    });
    button.current?.focus();
  };

  if (isOpen && onSave) {
    return (
      <Part heading={heading} title={labels.instructions} level={level}>
        <Form
          className="mt-2 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const text = String(new FormData(event.currentTarget).get("instructions") ?? "").trim();
            void save(() => onSave(text), close, onLate);
          }}
        >
          <Field
            name="instructions"
            validate={(text) => (String(text).trim().length > max ? labels.tooLong : null)}
          >
            <FieldLabel className="sr-only">{labels.instructions}</FieldLabel>
            <Textarea
              ref={field}
              autoGrow
              rows={6}
              defaultValue={instructions}
              className="max-h-96"
            />
            <CharacterCount
              max={max}
              unit="code-units"
              threshold={0.8}
              format={labels.left}
              limitLabel={labels.limit(max)}
              locale={locale}
            />
            <FieldError match="customError" />
            {chats.length > 0 && <FieldDescription>{labels.instructionsHint}</FieldDescription>}
          </Field>
          <p role="status" className="wrap-anywhere m-0 text-destructive text-sm empty:absolute">
            {hasFailed ? labels.notSaved : ""}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={isSaving}>
              {labels.save}
            </Button>
            <Button size="sm" variant="outline" disabled={isSaving} onClick={close}>
              {labels.cancel}
            </Button>
          </div>
        </Form>
      </Part>
    );
  }

  return (
    <Part
      heading={heading}
      title={labels.instructions}
      level={level}
      action={
        has &&
        onSave && (
          <IconButton
            ref={button}
            label={labels.changeInstructions}
            size="sm"
            variant="ghost"
            onClick={open}
          >
            <PencilIcon />
          </IconButton>
        )
      }
    >
      {has ? (
        <>
          <ShowMore
            lines={9}
            moreLabel={labels.more}
            lessLabel={labels.less}
            hiddenLabel={labels.instructions}
            size="sm"
            className="mt-1 text-sm/6"
          >
            <span className="wrap-anywhere whitespace-pre-line">{instructions}</span>
          </ShowMore>
          {instructionsAt !== undefined && (
            <p className="mt-2 mb-0 text-muted-foreground text-xs/5" suppressHydrationWarning>
              {labels.changedOn(day.format(instructionsAt))}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="wrap-anywhere mt-1 mb-0 text-muted-foreground text-sm">
            {onSave ? labels.noInstructions : labels.none}
          </p>
          {onSave && (
            <Button ref={button} size="sm" variant="secondary" className="mt-3" onClick={open}>
              <PencilIcon aria-hidden="true" />
              {labels.write}
            </Button>
          )}
        </>
      )}
    </Part>
  );
}

export interface FilesCardProps {
  heading: RefObject<HTMLHeadingElement | null>;
  files: readonly ProjectFile[];
  /** In bytes. */
  room: number;
  /** Which files weren't taken, and why. */
  trouble: string;
  /** Opens the dialog for files. Without it nobody may add any. */
  onAdd: (() => void) | undefined;
  onRemove: ((file: ProjectFile) => void) | undefined;
  onRetry: ((file: ProjectFile) => void) | undefined;
  level: 2 | 3;
  locale: string;
  labels: Labels;
}

/** The files that go along with each question, and how much room is left. */
export function FilesCard({
  heading,
  files,
  room,
  trouble,
  onAdd,
  onRemove,
  onRetry,
  level,
  locale,
  labels,
}: FilesCardProps) {
  const [isAll, setAll] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const shown = isAll || files.length <= FIRST + 1 ? files : files.slice(0, FIRST);
  const used = files.reduce((sum, { size }) => sum + size, 0);
  const inWords = labels.used(formatBytes(used, { locale }), formatBytes(room, { locale }));

  return (
    <Part
      heading={heading}
      title={labels.files}
      level={level}
      action={
        onAdd && (
          <Button size="sm" variant="ghost" className="-me-2" onClick={onAdd}>
            <PlusIcon aria-hidden="true" />
            {labels.add}
          </Button>
        )
      }
    >
      {files.length === 0 ? (
        <p className="m-0 mt-1 text-muted-foreground text-sm">{labels.none}</p>
      ) : (
        <>
          <Meter
            aria-label={labels.room}
            value={Math.min(used, room)}
            max={room}
            size="sm"
            locale={locale}
            getAriaValueText={() => inWords}
            className="mt-2"
          />
          <p className="mt-1.5 mb-0 text-muted-foreground text-xs/5" suppressHydrationWarning>
            {inWords}
          </p>
        </>
      )}
      <p role="status" className="wrap-anywhere m-0 text-destructive text-sm not-empty:mt-3">
        {trouble}
      </p>
      <ul ref={list} className="m-0 mt-2 list-none p-0 empty:hidden">
        {shown.map((file) => {
          const { id, name, size, status, error } = file;
          const Mark =
            status === "failed" ? FileWarningIcon : status === "reading" ? FileClockIcon : FileIcon;
          return (
            <li
              key={id}
              tabIndex={-1}
              className={`flex min-w-0 items-start gap-2.5 py-1.5 text-sm ${reachable}`}
            >
              <Mark aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="wrap-anywhere block">{name}</span>
                <span className="block text-muted-foreground text-xs/5" suppressHydrationWarning>
                  {formatBytes(size, { locale })}
                  {status === "reading" && `, ${labels.reading}`}
                </span>
                {status === "failed" && (
                  <span className="wrap-anywhere block text-destructive text-xs/5">
                    {labels.unreadable} {error}
                  </span>
                )}
                {status === "failed" && onRetry && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="mt-1.5"
                    onClick={({ currentTarget }) => {
                      // The button goes as soon as the file is being read.
                      currentTarget.closest("li")?.focus();
                      onRetry(file);
                    }}
                  >
                    <RotateCcwIcon aria-hidden="true" />
                    {labels.again}
                  </Button>
                )}
              </span>
              {onRemove && (
                <IconButton
                  label={labels.removeFile(name)}
                  size="sm"
                  variant="ghost"
                  className="-my-1 -me-1.5 text-muted-foreground"
                  onClick={() => onRemove(file)}
                >
                  <XIcon />
                </IconButton>
              )}
            </li>
          );
        })}
      </ul>
      {shown.length < files.length && (
        <Button
          size="sm"
          variant="outline"
          className="mt-2"
          onClick={() => {
            flushSync(() => setAll(true));
            focusNext(list.current);
          }}
        >
          {labels.allFiles(files.length)}
        </Button>
      )}
    </Part>
  );
}

export interface PeopleCardProps {
  people: readonly Person[];
  onInvite: (() => void) | undefined;
  level: 2 | 3;
  labels: Labels;
}

/** Who can see all of it, which everybody should know before they write something down. */
export function PeopleCard({ people, onInvite, level, labels }: PeopleCardProps) {
  const [isAll, setAll] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const shown = isAll || people.length <= FIRST + 1 ? people : people.slice(0, FIRST);
  return (
    <Part
      title={labels.seenBy}
      level={level}
      action={
        onInvite && (
          <Button size="sm" variant="ghost" className="-me-2" onClick={onInvite}>
            <UserPlusIcon aria-hidden="true" />
            {labels.invite}
          </Button>
        )
      }
    >
      <p className="wrap-anywhere m-0 mt-1 text-muted-foreground text-sm">
        {people.length > 1 ? labels.seeAll : labels.onlyYou}
      </p>
      {people.length > 1 && (
        <ul ref={list} className="m-0 mt-3 flex list-none flex-col gap-2.5 p-0">
          {shown.map(({ name, initials = initialsOf(name), src, role }) => (
            <li
              key={name}
              tabIndex={-1}
              className={`flex min-w-0 items-center gap-3 text-sm ${reachable}`}
            >
              <Avatar size="sm">
                {src && <AvatarImage src={src} alt="" />}
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <span className="min-w-0">
                <span className="wrap-anywhere block">{name}</span>
                {role && (
                  <span className="wrap-anywhere block text-muted-foreground text-xs/5">
                    {role}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {shown.length < people.length && (
        <Button
          size="sm"
          variant="outline"
          className="mt-3"
          onClick={() => {
            flushSync(() => setAll(true));
            focusNext(list.current);
          }}
        >
          {labels.allPeople(people.length)}
        </Button>
      )}
    </Part>
  );
}
