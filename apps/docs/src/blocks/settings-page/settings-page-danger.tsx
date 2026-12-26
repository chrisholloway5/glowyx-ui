"use client";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  InlineMessage,
  Input,
} from "glowyx-ui";
import { useId, useState } from "react";
import type { Refusal } from "./settings-page-answer";
import type { danger as ourDanger, labels as ourLabels } from "./settings-page-data";

interface DangerZoneProps {
  danger: NonNullable<typeof ourDanger>;
  /** Rejects with a Refusal. */
  onDelete: () => Promise<unknown>;
  labels: typeof ourLabels;
}

/** What can't be taken back. It doesn't wait for the bar, and asks before it does anything. */
export function DangerZone({ danger, onDelete, labels }: DangerZoneProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const id = useId();
  const { word } = danger;
  const isTyped = word === undefined || typed.trim() === word;

  async function remove() {
    if (!isTyped || isBusy) return;
    setIsBusy(true);
    setProblem(null);
    try {
      await onDelete();
      setIsOpen(false);
    } catch (reason) {
      const { message, isCalledOff, isTooEarly, isAnswer } = reason as Refusal;
      const words = isTooEarly ? labels.wait : isAnswer ? labels.notDeleted : labels.noAnswer;
      if (!isCalledOff) setProblem(message || words);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border border-destructive/40 p-4">
      <div className="min-w-0 grow basis-56">
        <p className="font-medium">{danger.title}</p>
        <p className="mt-0.5 text-pretty text-muted-foreground text-sm">{danger.text}</p>
      </div>
      <Button
        variant="outline"
        className="h-auto min-h-10 max-w-full whitespace-normal text-destructive"
        onClick={() => {
          setTyped("");
          setProblem(null);
          setIsOpen(true);
        }}
      >
        {danger.button}
      </Button>
      <AlertDialog open={isOpen} onOpenChange={(open) => !isBusy && setIsOpen(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{danger.question}</AlertDialogTitle>
            <AlertDialogDescription>{danger.loss}</AlertDialogDescription>
          </AlertDialogHeader>
          {word !== undefined && (
            // No Field: the form of the page would take it for one of its settings.
            <div className="flex flex-col gap-1.5">
              <label htmlFor={id} className="font-medium text-sm">
                {labels.type(word)}
              </label>
              <Input
                id={id}
                value={typed}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                onChange={(event) => setTyped(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  void remove();
                }}
              />
            </div>
          )}
          <InlineMessage tone="error" live="assertive">
            {problem}
          </InlineMessage>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" disabled={isBusy} />}>
              {labels.cancel}
            </AlertDialogClose>
            <Button
              variant="destructive"
              disabled={!isTyped}
              focusableWhenDisabled
              loading={isBusy}
              onClick={remove}
            >
              {danger.button}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
