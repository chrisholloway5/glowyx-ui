import { cn } from "cn";
import { CheckIcon, CircleIcon } from "lucide-react";
import { type KeyboardEvent, type RefObject, useId, useState } from "react";
import { Button } from "../components/ui/button.js";
import { Input } from "../components/ui/input.js";
import { safeUrl } from "./safe-url.js";

const ring =
  "rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

interface QuestionProps {
  panelRef: RefObject<HTMLFieldSetElement | null>;
  title: string;
  onKeyDown: (event: KeyboardEvent) => void;
  onCancel: () => void;
}

export interface StagePathNeedsProps extends QuestionProps {
  needs: readonly { id: string; label: string; done: boolean; href?: string | undefined }[];
  labels: {
    done: string;
    missing: string;
    allDone: string;
    move: string;
    cancel: string;
    open: (name: string) => string;
  };
  onMove: () => void;
}

/** What is missing before a move of a Stage Path. */
export function StagePathNeeds({
  panelRef,
  title,
  needs,
  labels,
  onKeyDown,
  onMove,
  onCancel,
}: StagePathNeedsProps) {
  const ready = needs.every((need) => need.done);
  return (
    <fieldset
      ref={panelRef as RefObject<HTMLFieldSetElement>}
      tabIndex={-1}
      data-slot="stage-path-needs"
      onKeyDown={onKeyDown}
      className={cn("flex min-w-0 flex-col items-start gap-2 border border-border p-3", ring)}
    >
      <legend data-slot="stage-path-legend" className="px-1 font-medium">
        {title}
      </legend>
      <ul data-slot="stage-path-list" className="flex flex-col gap-1">
        {needs.map((need) => {
          const address = safeUrl(need.href)?.href;
          return (
            <li
              data-slot="stage-path-item"
              key={need.id}
              className="flex min-h-6 flex-wrap items-center gap-2"
            >
              {need.done ? (
                <CheckIcon
                  data-slot="stage-path-icon"
                  aria-hidden="true"
                  className="size-4 shrink-0"
                />
              ) : (
                <CircleIcon
                  data-slot="stage-path-icon"
                  aria-hidden="true"
                  className="size-3 shrink-0"
                />
              )}
              <span data-slot="stage-path-text" className="min-w-0 wrap-anywhere">
                <span data-slot="stage-path-text" className="sr-only">
                  {need.done ? labels.done : labels.missing}:{" "}
                </span>
                <bdi>{need.label}</bdi>
              </span>
              {address && !need.done && (
                <a
                  data-slot="stage-path-link"
                  href={address}
                  aria-label={labels.open(need.label)}
                  className={cn("underline underline-offset-4", ring)}
                >
                  {labels.open(need.label)}
                </a>
              )}
            </li>
          );
        })}
      </ul>
      {ready && <p>{labels.allDone}</p>}
      <div data-slot="stage-path-line" className="flex flex-wrap gap-2">
        <Button
          size="sm"
          // Kept in the Tab order, so that it is read with what is missing above it.
          disabled={!ready}
          focusableWhenDisabled
          onClick={(event) => event.detail < 2 && onMove()}
        >
          {labels.move}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          {labels.cancel}
        </Button>
      </div>
    </fieldset>
  );
}

export interface StagePathEndQuestionProps extends QuestionProps {
  /** A lost end asks why. */
  lost: boolean;
  /** It is on its way. */
  busy: boolean;
  reasons: readonly string[] | undefined;
  labels: { reason: string; reasonNeeded: string; cancel: string };
  onLacking: () => void;
  onEnd: (reason: string | undefined) => void;
}

/** The yes before an end of a Stage Path, with the reason of a lost one. */
export function StagePathEndQuestion({
  panelRef,
  title,
  lost,
  busy,
  reasons,
  labels,
  onKeyDown,
  onLacking,
  onEnd,
  onCancel,
}: StagePathEndQuestionProps) {
  const id = useId();
  const [note, setNote] = useState("");
  const [lacking, setLacking] = useState(false);
  const why = lacking ? `${id}-lacking` : undefined;
  const confirm = () => {
    if (!lost) return onEnd(undefined);
    const text = note.trim();
    if (!text || (reasons && !reasons.includes(text))) {
      setLacking(true);
      onLacking();
      panelRef.current?.querySelector("input")?.focus();
      return;
    }
    onEnd(text);
  };
  return (
    <fieldset
      ref={panelRef as RefObject<HTMLFieldSetElement>}
      tabIndex={-1}
      data-slot="stage-path-end"
      onKeyDown={(event) => {
        onKeyDown(event);
        // Enter in the reason is the yes. A form around it isn't meant, nor is a word that an input
        // method ends with it.
        const { nativeEvent, target, key, keyCode, repeat } = event;
        if (key !== "Enter" || !(target instanceof HTMLInputElement)) return;
        if (nativeEvent.isComposing || keyCode === 229) return;
        event.preventDefault();
        if (!repeat) confirm();
      }}
      className={cn("flex min-w-0 flex-col items-start gap-2 border border-border p-3", ring)}
    >
      <legend data-slot="stage-path-legend" className="px-1 font-medium">
        {title}
      </legend>
      {lost &&
        (reasons ? (
          <div
            data-slot="stage-path-line"
            role="radiogroup"
            aria-label={labels.reason}
            aria-describedby={why}
            className="flex flex-col"
          >
            {reasons.map((reason) => (
              <label
                data-slot="stage-path-choice"
                key={reason}
                className="flex min-h-6 items-center gap-2"
              >
                <input
                  type="radio"
                  name={`${id}-reason`}
                  checked={note === reason}
                  onChange={() => {
                    setNote(reason);
                    setLacking(false);
                  }}
                />
                <bdi>{reason}</bdi>
              </label>
            ))}
          </div>
        ) : (
          <Input
            size="sm"
            aria-label={labels.reason}
            placeholder={labels.reason}
            aria-invalid={lacking || undefined}
            aria-describedby={why}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setLacking(false);
            }}
          />
        ))}
      {lacking && <p id={why}>{labels.reasonNeeded}</p>}
      <div data-slot="stage-path-line" className="flex flex-wrap gap-2">
        <Button size="sm" loading={busy} onClick={(event) => event.detail < 2 && confirm()}>
          {title}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} focusableWhenDisabled onClick={onCancel}>
          {labels.cancel}
        </Button>
      </div>
    </fieldset>
  );
}
