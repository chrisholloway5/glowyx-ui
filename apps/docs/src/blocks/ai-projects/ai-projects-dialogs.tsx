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
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  Textarea,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import type { Labels } from "./ai-projects-data";
import type { Details, Project } from "./ai-projects-types";

/** Whether something was kept: no `false`, and no error. */
export async function isKept(answer: unknown): Promise<boolean> {
  try {
    return (await answer) !== false;
  } catch {
    return false;
  }
}

/** Does what may throw at once, as before any promise. */
export const attempt = async (how: () => unknown): Promise<unknown> => how();

/**
 * Waits for what saves something. Until it is kept nothing closes, and with `false` or an error it says that
 * it wasn't. Somebody may close the form before that. Then `late` is called when it fails, and what is open by then is
 * left alone.
 */
export function useSaving() {
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");
  const run = useRef(0);
  useEffect(
    () => () => {
      run.current += 1;
    },
    [],
  );
  return {
    isSaving: state === "saving",
    hasFailed: state === "failed",
    reset: () => {
      run.current += 1;
      setState("idle");
    },
    save: async (how: () => unknown, then: () => void, late: () => void) => {
      run.current += 1;
      const { current: own } = run;
      setState("saving");
      const kept = await isKept(attempt(how));
      if (own !== run.current) {
        if (!kept) late();
        return;
      }
      setState(kept ? "idle" : "failed");
      if (kept) then();
    },
  };
}

interface DetailsDialogProps {
  /** `null` for a new one, and nothing while it is closed. */
  project: Project | null | undefined;
  onClose: () => void;
  onSave: (details: Details) => unknown;
  /** Called with the name when it wasn't kept, and the dialog is closed by then. */
  onLate: (name: string) => void;
  labels: Labels;
}

/** Asks for the name of a project and what it is about. */
export function DetailsDialog({ project, onClose, onSave, onLate, labels }: DetailsDialogProps) {
  const { isSaving, hasFailed, reset, save } = useSaving();
  const close = () => {
    reset();
    onClose();
  };
  return (
    <Dialog open={project !== undefined} onOpenChange={(isOpen) => !isOpen && close()}>
      <DialogContent closeLabel={labels.close}>
        <DialogHeader>
          <DialogTitle>{project ? labels.detailsTitle : labels.newProject}</DialogTitle>
        </DialogHeader>
        <Form
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const [name = "", description = ""] = ["name", "description"].map((key) =>
              String(data.get(key) ?? "").trim(),
            );
            void save(
              () => onSave({ name, description }),
              close,
              () => onLate(name),
            );
          }}
        >
          <Field
            name="name" // An empty one is what `required` is for.
            validate={(name) => (/^\s+$/.test(String(name)) ? labels.nameMissing : null)}
          >
            <FieldLabel>{labels.name}</FieldLabel>
            <Input required defaultValue={project?.name} autoComplete="off" />
            <FieldError match="valueMissing">{labels.nameMissing}</FieldError>
            <FieldError match="customError" />
          </Field>
          <Field name="description">
            <FieldLabel>
              {labels.description}{" "}
              <span className="font-normal text-muted-foreground">({labels.optional})</span>
            </FieldLabel>
            <Textarea autoGrow rows={2} defaultValue={project?.description} />
          </Field>
          <p role="status" className="m-0 text-destructive text-sm empty:absolute">
            {hasFailed ? labels.notSaved : ""}
          </p>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{labels.cancel}</DialogClose>
            <Button type="submit" loading={isSaving}>
              {project ? labels.save : labels.create}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

interface DeleteDialogProps {
  /** Nothing while it is closed. */
  project: Project | undefined;
  onClose: () => void;
  onDelete: (project: Project) => unknown;
  /** Called when it wasn't deleted, and the dialog is closed by then. */
  onLate: (project: Project) => void;
  /** The milder way. */
  onPutAway: ((project: Project) => void) | undefined;
  labels: Labels;
}

/** Says how much goes with a project, and offers to put it away in its place. */
export function DeleteDialog({
  project,
  onClose,
  onDelete,
  onLate,
  onPutAway,
  labels,
}: DeleteDialogProps) {
  const { isSaving, hasFailed, reset, save } = useSaving();
  const close = () => {
    reset();
    onClose();
  };
  return (
    <AlertDialog open={project !== undefined} onOpenChange={(isOpen) => !isOpen && close()}>
      <AlertDialogContent>
        {project && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="wrap-anywhere">
                {labels.deleteTitle(project.name)}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {labels.deleteText(
                  labels.chatCount(project.chats.length),
                  labels.fileCount(project.files.length),
                  project.people?.length ?? 1,
                )}
                {onPutAway && ` ${labels.putAwayInstead}`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <p role="status" className="m-0 text-destructive text-sm empty:absolute">
              {hasFailed ? labels.notDeleted : ""}
            </p>
            <AlertDialogFooter>
              <AlertDialogClose render={<Button variant="outline" />}>
                {labels.cancel}
              </AlertDialogClose>
              {onPutAway && (
                <Button
                  variant="outline"
                  onClick={() => {
                    close();
                    onPutAway(project);
                  }}
                >
                  {labels.putAway}
                </Button>
              )}
              <Button
                variant="destructive"
                loading={isSaving}
                onClick={() =>
                  void save(
                    () => onDelete(project),
                    close,
                    () => onLate(project),
                  )
                }
              >
                {labels.delete}
              </Button>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
