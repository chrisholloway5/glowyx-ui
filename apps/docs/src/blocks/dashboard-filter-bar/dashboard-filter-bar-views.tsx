"use client";

import {
  Button,
  Input,
  NativeSelect,
  NativeSelectOption,
  type UseDashboardStateResult,
  useAsyncAction,
} from "glowyx-ui";
import { type FocusEvent, useId, useLayoutEffect, useRef, useState } from "react";
import type { DashboardView, labels as ourLabels } from "./dashboard-filter-bar-data";

/**
 * Saves a query under a name. `view` is the one to change, and is missing for a new one. A promise makes
 * the button busy. One that is refused is said, and so is the message of `{ ok: false, message }`.
 */
export type SaveView = (name: string, query: string, view?: DashboardView) => unknown;

/** After so long without an answer the bar says that nobody knows. */
const PATIENCE = 30_000;

/** Why a view wasn't saved, in words for the reader. */
class Refusal extends Error {}

async function answerOf(ask: () => unknown, late: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const patience = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Refusal(late)), PATIENCE);
  });
  try {
    const answer = (await Promise.race([ask(), patience])) as
      | { ok?: unknown; message?: unknown }
      | null
      | undefined;
    if (typeof answer !== "object" || answer?.ok !== false) return;
    throw new Refusal(typeof answer.message === "string" ? answer.message : "");
  } finally {
    clearTimeout(timer);
  }
}

const plain = (name: string) => name.trim().toLocaleLowerCase();

/** The saved views: choose one, undo what was changed in it, or keep it. */
export function Views({
  views,
  state,
  onSaveView,
  labels,
}: {
  views: readonly DashboardView[];
  state: UseDashboardStateResult;
  onSaveView: SaveView | undefined;
  labels: typeof ourLabels;
}) {
  /** The view that was chosen, and what the page showed before that. */
  const [chosen, setChosen] = useState<{ id: string; before: string }>();
  const [naming, setNaming] = useState<string>();
  const [problem, setProblem] = useState("");
  const select = useRef<HTMLSelectElement>(null);
  const saveAs = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const ids = { field: useId(), problem: useId() };

  const shows = (view: DashboardView) => state.normalize(view.query) === state.query;
  const exact = views.filter(shows);
  const picked = views.find((view) => view.id === chosen?.id);
  // Back, and "Back to normal", leave the view: the page isn't a changed one of it.
  const isLeft =
    chosen !== undefined &&
    exact.length === 0 &&
    (state.isDefault || state.query === chosen.before);
  if (isLeft) setChosen(undefined);
  const current =
    exact.find((view) => view === picked) ??
    (state.isDefault ? undefined : exact[0]) ??
    (isLeft ? undefined : picked);
  const changed = current ? !exact.includes(current) : !state.isDefault;

  const save = useAsyncAction(
    async (_, name: string, query: string, view?: DashboardView) =>
      await answerOf(() => onSaveView?.(name, query, view), labels.saveLate),
  );
  /** Counts what was sent and what was left, so that a late answer is about nothing else. */
  const round = useRef(0);
  const isBusy = useRef(false);
  const run = async (name: string, view?: DashboardView) => {
    if (isBusy.current) return;
    isBusy.current = true;
    round.current += 1;
    const mine = round.current;
    setProblem("");
    const done = await save.run(name, state.query, view);
    if (mine !== round.current) return;
    isBusy.current = false;
    if (done.ok) setNaming(undefined);
    else setProblem((done.error instanceof Refusal && done.error.message) || labels.saveFailed);
  };

  // ---- The focus: buttons and the form go with what they do.
  const isInside = useRef(false);
  const isLeaving = useRef(false);
  useLayoutEffect(() => {
    const { activeElement, body } = document;
    const next = (isLeaving.current && saveAs.current) || select.current;
    isLeaving.current = false;
    if (isInside.current && (!activeElement || activeElement === body)) next?.focus();
  });
  const leave = () => {
    isLeaving.current = true;
    isBusy.current = false;
    round.current += 1;
    save.cancel();
    setProblem("");
    setNaming(undefined);
  };

  if (views.length === 0 && !onSaveView) return null;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only notes where the focus is.
    <div
      // Its parts stand in the row of the bar, and wrap with it.
      className="contents"
      onFocus={() => {
        isInside.current = true;
      }}
      onBlur={(event: FocusEvent<HTMLElement>) => {
        // The window was left, and not what is in it.
        if (document.activeElement === event.target) return;
        if (!event.currentTarget.contains(event.relatedTarget)) isInside.current = false;
      }}
    >
      <div className="min-w-0 max-w-full">
        <NativeSelect
          ref={select}
          size="sm"
          aria-label={labels.view}
          value={current?.id ?? ""}
          onChange={(event) => {
            const view = views.find((one) => one.id === event.target.value);
            setChosen(view && { id: view.id, before: state.query });
            setProblem("");
            state.apply(view?.query ?? "");
          }}
        >
          <NativeSelectOption value="">{labels.noView}</NativeSelectOption>
          {views.map((view) => (
            <NativeSelectOption key={view.id} value={view.id}>
              {view.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {current && changed && (
        <>
          <span className="rounded-md border border-border px-2 py-0.5 text-xs">
            {labels.changed}
          </span>
          <Button variant="ghost" size="sm" onClick={() => state.apply(current.query)}>
            {labels.undo}
          </Button>
        </>
      )}
      {onSaveView && current && changed && naming === undefined && (
        <Button
          variant="outline"
          size="sm"
          loading={save.pending}
          onClick={() => run(current.label, current)}
        >
          {labels.update}
        </Button>
      )}
      {onSaveView && changed && naming === undefined && (
        <Button
          ref={saveAs}
          variant="ghost"
          size="sm"
          disabled={save.pending}
          focusableWhenDisabled
          onClick={() => {
            setProblem("");
            setNaming("");
          }}
        >
          {labels.saveAs}
        </Button>
      )}
      {onSaveView && naming !== undefined && (
        <form
          className="flex min-w-0 flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const name = naming.trim();
            const isTaken = views.some((view) => plain(view.label) === plain(name));
            if (name && !isTaken) {
              void run(name);
              return;
            }
            if (isTaken) setProblem(labels.taken);
            input.current?.focus();
          }}
        >
          <label htmlFor={ids.field} className="sr-only">
            {labels.name}
          </label>
          <Input
            ref={input}
            id={ids.field}
            size="sm"
            className="w-40 max-w-full"
            placeholder={labels.name}
            value={naming}
            required
            autoFocus
            aria-invalid={problem !== "" || undefined}
            aria-describedby={problem ? ids.problem : undefined}
            onChange={(event) => {
              setNaming(event.target.value);
              setProblem("");
            }}
            onKeyDown={(event) => {
              // While a word is being composed, Escape is about that word.
              if (event.key === "Escape" && !event.nativeEvent.isComposing) leave();
            }}
          />
          <Button type="submit" size="sm" loading={save.pending}>
            {labels.save}
          </Button>
          <Button variant="ghost" size="sm" onClick={leave}>
            {labels.cancel}
          </Button>
        </form>
      )}
      {problem && (
        <p id={ids.problem} role="alert" className="text-destructive text-sm wrap-anywhere">
          {problem}
        </p>
      )}
    </div>
  );
}
