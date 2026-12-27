"use client";

import { cn } from "cn";
import { Button, DateSettingsProvider, IconButton } from "glowyx-ui";
import { XIcon } from "lucide-react";
import { type ComponentProps, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AllProjects } from "./ai-projects-all";
import {
  type Labels,
  instructionsMax as ourInstructionsMax,
  labels as ourLabels,
  locale as ourLocale,
  now as ourNow,
  sample as ourSample,
  text as ourText,
  timeZone as ourTimeZone,
  uploads as ourUploads,
} from "./ai-projects-data";
import { attempt, DeleteDialog, DetailsDialog, isKept } from "./ai-projects-dialogs";
import { type Done, OneProject } from "./ai-projects-one";
import { type Sample, useSampleSpace } from "./ai-projects-sample";
import type { Project, Space } from "./ai-projects-types";

export interface AiProjectsProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Your projects: what is there, and what the page asks of them. Without it the sample is shown. */
  space?: Space;
  /** The projects of the sample. */
  sample?: Sample;
  title?: string;
  emptyTitle?: string;
  empty?: string;
  /** Stays below the box: that a model writes in here, and can be wrong. */
  notice?: string;
  /** What may be added: endings and types, the most bytes of one, and the bytes of all together. */
  uploads?: { accept: string; maxSize: number; room: number };
  /** The most letters that instructions may have. */
  instructionsMax?: number;
  /** Whether the projects are on their way. */
  loading?: boolean;
  /** The address of a project, and with `null` of the list of all, so that they open in a new tab too. */
  hrefOf?: (id: string | null) => string;
  /** The level of the page's heading. */
  headingLevel?: 1 | 2;
  labels?: Partial<Labels>;
  locale?: string;
  timeZone?: string;
  /** The time on the server, for how long ago something was. The reader's own clock counts after that. */
  now?: string | number;
}

/** All projects, and one of them: its chats, and the instructions and files that go along with each question. */
export function AiProjects({ space, sample = ourSample, now, ...props }: AiProjectsProps) {
  return space ? (
    <Page {...props} space={space} now={now} />
  ) : (
    <WithSample {...props} sample={sample} now={now ?? ourNow} />
  );
}

function WithSample({ sample, ...props }: Omit<PageProps, "space"> & { sample: Sample }) {
  return <Page {...props} space={useSampleSpace(sample)} />;
}

type PageProps = Omit<AiProjectsProps, "space" | "sample" | "now"> & {
  space: Space;
  now: string | number | undefined;
};

function Page({
  space,
  title = ourText.title,
  emptyTitle = ourText.emptyTitle,
  empty = ourText.empty,
  notice = ourText.notice,
  uploads = ourUploads,
  instructionsMax = ourInstructionsMax,
  loading = false,
  hrefOf,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  now,
  className,
  ...props
}: PageProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { projects, openId, openProject, createProject, changeProject, deleteProject } = space;
  const [done, setDone] = useState<Done | null>(null);
  /** `null` for a new one. */
  const [edited, setEdited] = useState<Project | null | undefined>();
  const [doomed, setDoomed] = useState<Project | undefined>();
  const heading = useRef<HTMLHeadingElement>(null);
  const project = projects.find(({ id }) => id === openId);

  const closeDone = () => {
    setDone(null);
    (done?.place?.current ?? heading.current)?.focus({ preventScroll: true });
  };
  const sayNotKept = (name: string) => setDone({ text: labels.notKept(name) });
  /** Says nothing before it is kept. Whoever has opened another page by then stays there. */
  async function doIt(how: () => unknown, name: string, next: Done, then?: () => void) {
    let answer: unknown;
    try {
      answer = how();
    } catch {
      answer = false;
    }
    const isLater = answer instanceof Promise;
    const kept = isLater ? await isKept(answer) : answer !== false;
    setDone(kept ? next : { text: labels.notKept(name) });
    if (!kept) return;
    if (!isLater) next.place?.current?.focus({ preventScroll: true });
    then?.();
  }
  // What was pressed goes with what it stood for, now or when the app has heard of it, and the focus with it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a row can go with each change of the projects
  useEffect(() => {
    const { activeElement } = document;
    if (!activeElement || activeElement === document.body)
      done?.place?.current?.focus({ preventScroll: true });
  }, [projects, done]);

  // Another page of it: the focus goes to its heading, as on a page that is loaded.
  const shown = useRef(openId);
  useLayoutEffect(() => {
    if (shown.current === openId) return;
    shown.current = openId;
    heading.current?.focus();
  }, [openId]);

  const canPutAway = space.putAway !== undefined;
  const putAway = ({ id, name }: Project) =>
    doIt(
      () => space.putAway?.(id, true),
      name,
      {
        text: labels.isPutAway(name),
        undo: (last) => last.putAway?.(id, false),
        needs: id,
      },
      () => shown.current === id && openProject(null),
    );
  const bringBack = ({ id, name }: Project) =>
    doIt(() => space.putAway?.(id, false), name, {
      text: labels.isBack(name),
      undo: (last) => last.putAway?.(id, true),
      needs: id,
      place: heading,
    });

  return (
    <DateSettingsProvider locale={locale} timeZone={timeZone} now={now}>
      <div
        className={cn(
          "@container/projects flex min-h-dvh min-w-0 flex-col bg-background text-foreground",
          className,
        )}
        {...props}
      >
        <div className="mx-auto w-full max-w-[76rem] flex-1 px-4 pt-6 pb-12 @2xl/projects:px-8 @2xl/projects:pt-10">
          {openId === null || loading ? (
            <AllProjects
              title={title}
              emptyTitle={emptyTitle}
              empty={empty}
              projects={projects}
              loading={loading}
              heading={heading}
              hrefOf={hrefOf}
              onOpen={openProject}
              onNew={createProject && (() => setEdited(null))}
              onBringBack={canPutAway ? bringBack : undefined}
              level={headingLevel}
              labels={labels}
            />
          ) : (
            <OneProject
              // Another project begins without the search and the open form of this one.
              key={openId}
              space={space}
              project={project}
              notice={notice}
              uploads={uploads}
              instructionsMax={instructionsMax}
              heading={heading}
              hrefOf={hrefOf}
              onEdit={changeProject && setEdited}
              onPutAway={canPutAway ? putAway : undefined}
              onBringBack={canPutAway ? bringBack : undefined}
              onDelete={deleteProject && setDoomed}
              onDo={doIt}
              onLate={sayNotKept}
              level={headingLevel}
              locale={locale}
              timeZone={timeZone}
              labels={labels}
            />
          )}
        </div>
        {/* It stays until it is closed: nobody has to be quick to take something back. */}
        <div className="pointer-events-none sticky bottom-0 z-10 flex justify-center px-4">
          <p role="status" className="sr-only">
            {done?.text}
          </p>
          {done && (
            <div className="pointer-events-auto mb-4 flex min-w-0 max-w-xl items-center gap-2 rounded-lg border border-border bg-popover py-2 ps-4 pe-2 text-popover-foreground text-sm shadow-lg">
              <span aria-hidden="true" className="wrap-anywhere line-clamp-3 min-w-0 flex-1">
                {done.text}
              </span>
              {done.undo && projects.some(({ id }) => id === done.needs) && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    closeDone();
                    const isBack = await isKept(attempt(() => done.undo?.(space)));
                    if (!isBack) setDone({ ...done, text: `${labels.notUndone} ${done.text}` });
                  }}
                >
                  {labels.undo}
                </Button>
              )}
              <IconButton label={labels.close} size="sm" variant="ghost" onClick={closeDone}>
                <XIcon />
              </IconButton>
            </div>
          )}
        </div>
        <DetailsDialog
          project={edited}
          onClose={() => setEdited(undefined)}
          onSave={(details) =>
            edited ? changeProject?.(edited.id, details) : createProject?.(details)
          }
          onLate={(name) =>
            edited ? sayNotKept(edited.name) : setDone({ text: labels.notMade(name) })
          }
          labels={labels}
        />
        <DeleteDialog
          project={doomed}
          onClose={() => setDoomed(undefined)}
          onDelete={async ({ id, name }) => {
            const answer = await deleteProject?.(id);
            if (answer !== false) setDone({ text: labels.isDeleted(name) });
            return answer;
          }}
          onLate={({ name }) => sayNotKept(name)}
          onPutAway={canPutAway && doomed && !doomed.isAway ? putAway : undefined}
          labels={labels}
        />
      </div>
    </DateSettingsProvider>
  );
}
