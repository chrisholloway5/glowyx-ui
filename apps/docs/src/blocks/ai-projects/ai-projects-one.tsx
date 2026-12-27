"use client";

import {
  AvatarGroup,
  Button,
  checkFiles,
  formatBytes,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  type UsePromptInputReturn,
  usePromptInput,
} from "glowyx-ui";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ArrowLeftIcon,
  EllipsisIcon,
  FilesIcon,
  PencilIcon,
  ScrollTextIcon,
  Trash2Icon,
} from "lucide-react";
import { type ReactNode, type RefObject, useImperativeHandle, useRef, useState } from "react";
import { titleClasses, Way } from "./ai-projects-all";
import { Chats } from "./ai-projects-chats";
import type { Labels } from "./ai-projects-data";
import { FilesCard, InstructionsCard, PeopleCard } from "./ai-projects-side";
import type { Project, Space } from "./ai-projects-types";

/** What has just been done, and how it is taken back. */
export interface Done {
  text: string;
  /** It gets the projects as they are by then, and gives what they answer. */
  undo?: ((space: Space) => unknown) | undefined;
  /** The project that taking it back needs. Somebody else can delete it in the meantime. */
  needs?: string | undefined;
  /** Takes the focus: what was pressed goes, and later the button that takes it back. */
  place?: RefObject<HTMLElement | null> | undefined;
}

export interface OneProjectProps {
  space: Space;
  /** Nothing when it isn't there any more. */
  project: Project | undefined;
  notice: string;
  uploads: { accept: string; maxSize: number; room: number };
  instructionsMax: number;
  heading: RefObject<HTMLHeadingElement | null>;
  hrefOf: ((id: string | null) => string) | undefined;
  onEdit: ((project: Project) => void) | undefined;
  onPutAway: ((project: Project) => void) | undefined;
  onBringBack: ((project: Project) => void) | undefined;
  onDelete: ((project: Project) => void) | undefined;
  /** Says what has been done, once `how` is kept, or that `name` is as it was. */
  onDo: (how: () => unknown, name: string, done: Done) => void;
  /** Says that something wasn't kept. */
  onLate: (name: string) => void;
  level: 1 | 2;
  locale: string;
  timeZone: string;
  labels: Labels;
}

/** One project: a box to ask in, with what goes along below it, its chats, and beside them all that it holds. */
export function OneProject({
  space,
  project,
  notice,
  uploads,
  instructionsMax,
  heading,
  hrefOf,
  onEdit,
  onPutAway,
  onBringBack,
  onDelete,
  onDo,
  onLate,
  level,
  locale,
  timeZone,
  labels,
}: OneProjectProps) {
  const [trouble, setTrouble] = useState("");
  const [isBack, setBack] = useState(false);
  const box = useRef<UsePromptInputReturn>(null);
  const instructions = useRef<HTMLHeadingElement>(null);
  const shelf = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLHeadingElement>(null);
  const Title = `h${level}` as "h1";
  const next = level === 1 ? 2 : 3;

  const back = (
    <Way
      href={hrefOf?.(null)}
      onOpen={() => space.openProject(null)}
      className="inline-flex min-h-8 items-center gap-1.5 text-muted-foreground text-sm hover:text-foreground"
    >
      <ArrowLeftIcon aria-hidden="true" className="size-4 rtl:-scale-x-100" />
      {labels.back}
    </Way>
  );
  if (!project) {
    return (
      <>
        {back}
        <Title ref={heading} tabIndex={-1} className={`mt-2 ${titleClasses}`}>
          {labels.lost}
        </Title>
        <p className="wrap-anywhere mt-2 mb-0 text-muted-foreground">{labels.lostHint}</p>
      </>
    );
  }

  const { id, name, description, files, people = [], isAway = false } = project;
  const addFiles = isAway ? undefined : space.addFiles;
  const ready = files.filter(({ status }) => status === "ready").length;
  const hasInstructions = project.instructions.trim() !== "";

  function take(chosen: readonly File[], rejected: readonly File[]) {
    if (!addFiles) {
      setTrouble(labels.noUploads);
      return;
    }
    const size = (bytes: number) => formatBytes(bytes, { locale });
    const { accepted, refused } = checkFiles(chosen, {
      accept: uploads.accept,
      maxSize: uploads.maxSize,
    });
    const said = [
      ...rejected.map((file) => labels.refused(file.name, "type", "")),
      ...refused.map(({ file, problem }) =>
        labels.refused(file.name, problem, size(uploads.maxSize)),
      ),
    ];
    let left = uploads.room - files.reduce((sum, file) => sum + file.size, 0);
    const added = accepted.filter((file) => {
      if (files.some((one) => one.name === file.name && one.size === file.size)) {
        said.push(labels.refused(file.name, "duplicate", ""));
        return false;
      }
      if (file.size > left) {
        said.push(labels.noRoom(file.name, size(file.size), size(Math.max(0, left))));
        return false;
      }
      left -= file.size;
      return true;
    });
    setTrouble(said.join(" "));
    if (added.length > 0) addFiles(id, added);
  }

  function ask(question: string): unknown {
    const end = (answer: unknown) => {
      setBack(answer === false);
      return answer;
    };
    setBack(false);
    const sent = space.ask(id, question);
    // An error is one more way to say that it wasn't sent.
    return sent instanceof Promise ? sent.then(end, () => end(false)) : end(sent);
  }

  const hasMenu = onEdit || onPutAway || onBringBack || onDelete;
  return (
    <>
      {back}
      <div className="mt-2 flex min-w-0 items-start gap-3">
        <div className="min-w-0 flex-1">
          <Title ref={heading} tabIndex={-1} className={titleClasses}>
            {name}
          </Title>
          {description && (
            <p className="wrap-anywhere mt-1.5 mb-0 max-w-prose text-pretty text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {people.length > 1 && (
          <AvatarGroup
            label={labels.people}
            people={people.map(({ name: who, src }) => ({ name: who, src }))}
            max={4}
            moreLabel={labels.morePeople}
            size="sm"
            className="mt-1 @max-[40rem]/projects:hidden"
          />
        )}
        {hasMenu && (
          <Menu>
            <MenuTrigger render={<IconButton label={labels.options} variant="ghost" />}>
              <EllipsisIcon />
            </MenuTrigger>
            <MenuContent align="end">
              {onEdit && (
                <MenuItem onClick={() => onEdit(project)}>
                  <PencilIcon aria-hidden="true" />
                  {labels.change}
                </MenuItem>
              )}
              {isAway
                ? onBringBack && (
                    <MenuItem onClick={() => onBringBack(project)}>
                      <ArchiveRestoreIcon aria-hidden="true" />
                      {labels.bringBack}
                    </MenuItem>
                  )
                : onPutAway && (
                    <MenuItem onClick={() => onPutAway(project)}>
                      <ArchiveIcon aria-hidden="true" />
                      {labels.putAway}
                    </MenuItem>
                  )}
              {onDelete && (
                <>
                  <MenuSeparator />
                  <MenuItem variant="destructive" onClick={() => onDelete(project)}>
                    <Trash2Icon aria-hidden="true" />
                    {labels.delete}
                  </MenuItem>
                </>
              )}
            </MenuContent>
          </Menu>
        )}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-x-10 gap-y-10 @min-[60rem]/projects:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0">
          {isAway ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-muted/60 px-5 py-4 text-sm">
              <p className="wrap-anywhere m-0 min-w-0 flex-[1_1_16rem]">{labels.isAway}</p>
              {onBringBack && (
                <Button size="sm" variant="secondary" onClick={() => onBringBack(project)}>
                  {labels.bringBack}
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* The question lies on top of what goes along with it. */}
              <div className="rounded-[calc(var(--radius)*1.5+0.375rem)] bg-muted p-1.5 forced-colors:border">
                <PromptInput
                  label={labels.box}
                  draftKey={`ai-projects-${id}`}
                  accept={addFiles && uploads.accept}
                  // Dropped files go into the project. Without this the browser would open them in place of the page.
                  onFiles={(chosen, { rejected }) => take(chosen, rejected)}
                  dropOnPage
                  size="lg"
                  onSubmit={({ text }) => ask(text)}
                >
                  <Reach box={box} />
                  <PromptInputTextarea
                    label={labels.box}
                    placeholder={labels.placeholder}
                    submitHint={labels.keys}
                  />
                  <PromptInputToolbar>
                    <PromptInputSubmit sendLabel={labels.send} />
                  </PromptInputToolbar>
                </PromptInput>
                <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 px-3 pt-2 pb-1 text-sm">
                  {hasInstructions || ready > 0 ? (
                    <>
                      <span className="text-muted-foreground">{labels.along}</span>
                      {hasInstructions && (
                        <Along to={instructions}>
                          <ScrollTextIcon aria-hidden="true" />
                          {labels.alongInstructions}
                        </Along>
                      )}
                      {ready > 0 && (
                        <Along to={shelf}>
                          <FilesIcon aria-hidden="true" />
                          {labels.fileCount(ready)}
                        </Along>
                      )}
                    </>
                  ) : (
                    <span className="wrap-anywhere py-1.5 text-muted-foreground">
                      {labels.alongNothing}
                    </span>
                  )}
                  {files.length > ready && (
                    <span className="wrap-anywhere text-muted-foreground">
                      {labels.alongNot(files.length - ready)}
                    </span>
                  )}
                </div>
              </div>
              <p
                role="status"
                className="wrap-anywhere m-0 px-4 text-destructive text-sm not-empty:pt-2"
              >
                {isBack ? labels.notSent : ""}
              </p>
              <p className="wrap-anywhere m-0 px-4 pt-2 text-muted-foreground text-xs/5">
                {notice}
              </p>
            </>
          )}
          <Chats
            heading={list}
            project={project}
            others={space.projects.filter((one) => one.id !== id && !one.isAway)}
            onMove={
              space.moveChat &&
              ((chat, to) =>
                onDo(() => space.moveChat?.(chat.id, id, to?.id ?? null), chat.title, {
                  text: to ? labels.isIn(chat.title, to.name) : labels.isOut(chat.title),
                  undo: ({ moveChat }) => moveChat?.(chat.id, to?.id ?? null, id),
                  needs: id,
                  place: list,
                }))
            }
            level={next}
            labels={labels}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-8">
          <InstructionsCard
            heading={instructions}
            project={project}
            max={instructionsMax}
            onSave={
              isAway || !space.changeInstructions
                ? undefined
                : (text) => space.changeInstructions?.(id, text)
            }
            onLate={() => onLate(name)}
            level={next}
            locale={locale}
            timeZone={timeZone}
            labels={labels}
          />
          <FilesCard
            heading={shelf}
            files={files}
            room={uploads.room}
            trouble={trouble}
            onAdd={addFiles && (() => box.current?.openFiles())}
            onRemove={
              isAway || !space.removeFile
                ? undefined
                : (file) => {
                    setTrouble("");
                    onDo(() => space.removeFile?.(id, file.id), file.name, {
                      text: labels.isOut(file.name),
                      undo: space.restoreFile && (({ restoreFile }) => restoreFile?.(id, file.id)),
                      needs: id,
                      place: shelf,
                    });
                  }
            }
            onRetry={
              isAway || !space.retryFile ? undefined : (file) => space.retryFile?.(id, file.id)
            }
            level={next}
            locale={locale}
            labels={labels}
          />
          <PeopleCard
            people={people}
            onInvite={isAway || !space.invite ? undefined : () => space.invite?.(id)}
            level={next}
            labels={labels}
          />
        </div>
      </div>
    </>
  );
}

interface AlongProps {
  to: RefObject<HTMLElement | null>;
  children: ReactNode;
}

/** Leads from the box to what goes along with a question. */
function Along({ to, children }: AlongProps) {
  return (
    <Button
      size="sm"
      variant="ghost"
      className="-mx-1 px-2"
      onClick={() => {
        to.current?.focus({ preventScroll: true });
        to.current?.scrollIntoView({ block: "center" });
      }}
    >
      {children}
    </Button>
  );
}

/** Only what stands in a PromptInput gets at its dialog for files. This hands it out. */
function Reach({ box }: { box: RefObject<UsePromptInputReturn | null> }) {
  const prompt = usePromptInput();
  useImperativeHandle(box, () => prompt, [prompt]);
  return null;
}
