"use client";

import { cn } from "cn";
import {
  type FormEvent,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type Ref,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useEarlyText } from "../../hooks/use-early-text.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { AccessRightSelect } from "../../lib/access-list-parts.js";
import {
  type AccessListLabels,
  type AccessRight,
  type AccessSize,
  accessListLabels,
  accessSizes,
} from "../../lib/access-list-rules.js";
import { refusalText, runOrRefuse } from "../../lib/refusal-text.js";
import { Button } from "./button.js";
import { Textarea } from "./textarea.js";

export interface AccessListAddOwnProps {
  /** Draws the field in which people are chosen. */
  picker: (props: { value: string[]; onValueChange: (value: string[]) => void }) => ReactNode;
  /** Adds them. A rejected promise keeps what was entered and shows its message. */
  onAdd: (ids: string[], right: string, note: string) => unknown;
  /** What can be given. */
  rights: readonly AccessRight[];
  /** The id of the right that is chosen at first. Default the first one. */
  defaultRight?: string | undefined;
  /** Default `"md"`. */
  size?: AccessSize | undefined;
  /** The words, for another language. */
  labels?: Partial<AccessListLabels> | undefined;
}

export type AccessListAddProps = Omit<PartProps<"form">, keyof AccessListAddOwnProps | "children"> &
  AccessListAddOwnProps;

/** Adds people with a right and a note. */
export const AccessListAdd = forwardRef<HTMLFormElement, AccessListAddProps>(function AccessListAdd(
  { picker, onAdd, rights, defaultRight, size = "md", labels, className, ...props },
  ref,
) {
  const words = { ...accessListLabels, ...labels };
  const [ids, setIds] = useState<string[]>([]);
  const [right, setRight] = useState<string | undefined>(undefined);
  const [note, setNote] = useState("");
  // The hook wants an input; a textarea has the same value.
  const field = useRef<HTMLInputElement>(null);
  useEarlyText(field, ({ value }) => setNote(value));
  const [isMissing, setMissing] = useState(false);
  const { announce, region } = useAnnounce();
  // A right that is no longer offered isn't given, and the first in the list may be the highest.
  const chosen = [right, defaultRight, rights[0]?.id].find((id) =>
    rights.some((each) => each.id === id),
  );
  const action = useAsyncAction((_, given: string) =>
    runOrRefuse(() => onAdd(ids, given, note.trim())),
  );

  return usePart(
    "form",
    "access-list-add",
    cn("flex w-full min-w-0 flex-col items-start gap-2", accessSizes[size]),
    {
      className,
      ...props,
      children: (
        <>
          <div data-slot="access-list-picker" className="w-full min-w-0">
            {picker({
              value: ids,
              onValueChange: (next) => {
                setIds(next);
                setMissing(false);
              },
            })}
          </div>
          {isMissing && (
            <p data-slot="access-list-failed" role="alert" className="text-destructive">
              {words.nobody}
            </p>
          )}
          <Textarea
            ref={field as Ref<HTMLElement> as Ref<HTMLTextAreaElement>}
            rows={2}
            aria-label={words.note}
            placeholder={words.note}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div
            data-slot="access-list-actions"
            className="flex min-w-0 max-w-full flex-wrap items-center gap-2"
          >
            <AccessRightSelect
              name={words.newRight}
              value={chosen ?? ""}
              rights={rights}
              size={size}
              onChange={setRight}
            />
            <Button
              type="submit"
              size={size}
              loading={action.pending}
              disabled={chosen === undefined}
              focusableWhenDisabled
            >
              {words.add}
            </Button>
          </div>
          {action.error !== null && (
            <p data-slot="access-list-failed" role="alert" className="text-destructive">
              {refusalText(action.error, words.failed)}
            </p>
          )}
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      noValidate: true,
      onSubmit: async (event: FormEvent) => {
        event.preventDefault();
        // React hands it on to a form round the dialog that this one may stand in.
        event.stopPropagation();
        if (chosen === undefined) return;
        setMissing(ids.length === 0);
        if (ids.length === 0) {
          action.reset();
          return;
        }
        const result = await action.run(chosen);
        if (!result.ok) return;
        // What was chosen or written while it was on its way stays.
        setIds((now) => now.filter((id) => !ids.includes(id)));
        setNote((now) => (now === note ? "" : now));
        announce(words.added(ids.length));
      },
    },
  );
});
