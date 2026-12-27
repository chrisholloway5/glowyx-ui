"use client";

import { cn } from "cn";
import { TriangleAlertIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Alert, AlertDescription } from "./alert.js";
import { Button } from "./button.js";
import {
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
} from "./description-list.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
} from "./dialog.js";
import { DialogBody } from "./dialog-layout.js";
import { ShowMore } from "./show-more.js";

export interface SummaryChange {
  /** What tells the field from the others. */
  name: string;
  /** The field's name, as people know it. */
  label: string;
  /** Changes of one section stand together under it. */
  section?: string | undefined;
  before: ReactNode;
  after: ReactNode;
  /** What it leads to, such as "from 1 June, 14 customers". */
  effect?: ReactNode | undefined;
  /** Marks a change to look at twice. Default `"default"`. */
  tone?: "default" | "warning" | undefined;
}

export interface ChangeSummaryLabels {
  /** Default "Before". */
  before: string;
  /** Default "Now". */
  now: string;
  /** Stands for a value that is not there. Default "empty". */
  empty: string;
  /** Default "Warning". */
  warning: string;
  /** The button of a change. Default "Take back". */
  takeBack: string;
  /** What a screen reader reads for it. Default "Take back the change of Price". */
  takeBackName: (label: string) => string;
  /** Folds a long value open. Default "More". */
  more: string;
  /** Default "Less". */
  less: string;
  /** Default "Nothing to save". */
  nothing: string;
  /** The dialog's title. Default "Check your changes". */
  title: string;
  /** Default "Save". */
  save: string;
  /** Default "Cancel". */
  cancel: string;
  /** Takes the place of Save with nothing left. Default "Close". */
  close: string;
  /** Default "That didn't work. Try again.". */
  failed: string;
}

export interface ChangeSummaryOwnProps {
  /** What differs. */
  changes: readonly SummaryChange[];
  /** Takes one back. Without it there is no button. */
  onTakeBack?: ((name: string) => void) | undefined;
  /** What stands there with no change. Default "Nothing to save". */
  empty?: ReactNode | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Its words, for another language. */
  labels?: Partial<ChangeSummaryLabels> | undefined;
}

export type ChangeSummaryProps = ChangeSummaryOwnProps &
  Omit<PartProps<"div">, keyof ChangeSummaryOwnProps | "children">;

const defaults: ChangeSummaryLabels = {
  before: "Before",
  now: "Now",
  empty: "empty",
  warning: "Warning",
  takeBack: "Take back",
  takeBackName: (label) => `Take back the change of ${label}`,
  more: "More",
  less: "Less",
  nothing: "Nothing to save",
  title: "Check your changes",
  save: "Save",
  cancel: "Cancel",
  close: "Close",
  failed: "That didn’t work. Try again.",
};

const sizes = { sm: "gap-3 text-sm", md: "gap-4 text-sm", lg: "gap-5 text-base" };

/** Changes of one section together, in the order the sections first come. */
function sectionsOf(changes: readonly SummaryChange[]) {
  const sections = new Map<string, SummaryChange[]>();
  for (const change of changes) {
    const name = change.section ?? "";
    const list = sections.get(name);
    if (list) list.push(change);
    else sections.set(name, [change]);
  }
  return [...sections];
}

type ListProps = ChangeSummaryProps & {
  /** Where the focus goes once the last change is taken back. */
  fallback?: RefObject<HTMLElement | null> | undefined;
};

const List = forwardRef<HTMLElement, ListProps>(function ChangeSummaryList(
  { changes, onTakeBack, empty, size = "md", labels, fallback, className, ...props },
  forwardedRef,
) {
  const say = { ...defaults, ...labels };
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const nothing = useRef<HTMLDivElement>(null);
  const headings = useId();
  const sections = sectionsOf(changes);
  /** The place of the change that was taken back, in the order on the page. */
  const taken = useRef(0);
  const order = sections.flatMap(([, list]) => list.map(({ name }) => name));

  useFocusHandover(root, order.join("\n"), () => {
    const buttons = root.current?.querySelectorAll<HTMLElement>("[data-take-back]");
    const next = buttons?.[Math.min(taken.current, buttons.length - 1)];
    return next ?? fallback?.current ?? nothing.current;
  });

  const value = (node: ReactNode) =>
    node == null || node === "" || node === false ? (
      <em data-slot="change-summary-empty-value" className="text-muted-foreground">
        {say.empty}
      </em>
    ) : (
      <ShowMore lines={3} moreLabel={say.more} lessLabel={say.less} size="sm">
        <bdi>{node}</bdi>
      </ShowMore>
    );

  return usePart(
    "div",
    "change-summary",
    cn("wrap-break-word flex w-full min-w-0 flex-col", sizes[size], className),
    {
      ...props,
      children: (
        <>
          {changes.length === 0 && (
            <div
              ref={nothing}
              tabIndex={-1}
              data-slot="change-summary-nothing"
              className="rounded-sm text-muted-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              {empty ?? say.nothing}
            </div>
          )}
          {sections.map(([section, list], place) => (
            <div
              key={section}
              data-slot="change-summary-section"
              className="flex min-w-0 flex-col gap-2"
            >
              {section && (
                <h3
                  data-slot="change-summary-heading"
                  id={`${headings}-${place}`}
                  className="m-0 font-semibold"
                >
                  {section}
                </h3>
              )}
              <DescriptionList aria-labelledby={section ? `${headings}-${place}` : undefined}>
                {list.map((change) => (
                  <DescriptionItem
                    key={change.name}
                    data-tone={change.tone ?? "default"}
                    className="min-w-0 rounded-lg border border-border p-3 data-[tone=warning]:border-warning"
                  >
                    <DescriptionTerm className="flex items-center gap-1.5">
                      {change.tone === "warning" && (
                        <>
                          <TriangleAlertIcon
                            data-slot="change-summary-icon"
                            aria-hidden="true"
                            className="size-4 shrink-0 text-warning"
                          />
                          <span data-slot="change-summary-text" className="sr-only">
                            {say.warning}:{" "}
                          </span>
                        </>
                      )}
                      <span data-slot="change-summary-text" className="min-w-0 wrap-anywhere">
                        {change.label}
                      </span>
                    </DescriptionTerm>
                    <DescriptionValue>
                      <div data-slot="change-summary-box" className="flex min-w-0 flex-col gap-1">
                        <div
                          data-slot="change-summary-before"
                          className="min-w-0 text-muted-foreground"
                        >
                          <span data-slot="change-summary-text" className="font-medium">
                            {say.before}:{" "}
                          </span>
                          {value(change.before)}
                        </div>
                        <div data-slot="change-summary-after" className="min-w-0">
                          <span data-slot="change-summary-text" className="font-medium">
                            {say.now}:{" "}
                          </span>
                          {value(change.after)}
                        </div>
                        {change.effect != null && (
                          <div data-slot="change-summary-effect" className="text-muted-foreground">
                            {change.effect}
                          </div>
                        )}
                        {onTakeBack && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="self-start"
                            data-take-back=""
                            aria-label={say.takeBackName(change.label)}
                            onClick={() => {
                              taken.current = order.indexOf(change.name);
                              onTakeBack(change.name);
                            }}
                          >
                            {say.takeBack}
                          </Button>
                        )}
                      </div>
                    </DescriptionValue>
                  </DescriptionItem>
                ))}
              </DescriptionList>
            </div>
          ))}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
});

/**
 * Lists what will be different before one saves: each field with its old and its new value. It finds
 * no changes itself: it takes a list.
 */
export const ChangeSummary = forwardRef<HTMLElement, ChangeSummaryProps>(
  function ChangeSummary(props, ref) {
    return <List ref={ref} {...props} />;
  },
);

export interface ChangeSummaryDialogOwnProps extends ChangeSummaryOwnProps {
  /** Whether it is open. */
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when it opens or closes. */
  onOpenChange?: DialogProps["onOpenChange"] | undefined;
  /** What opens it, such as a Button. */
  children?: ReactElement | undefined;
  /** Saves. A promise keeps the dialog, with the button loading; a rejection is shown. */
  onSave: () => unknown;
  /** Default "Check your changes". */
  title?: ReactNode | undefined;
  /** Read out after the title. */
  description?: ReactNode | undefined;
}

export type ChangeSummaryDialogProps = ChangeSummaryDialogOwnProps &
  Omit<PartProps<"div">, keyof ChangeSummaryDialogOwnProps | "children">;

/** `ChangeSummary` in a dialog, with Save. */
export const ChangeSummaryDialog = forwardRef<HTMLDivElement, ChangeSummaryDialogProps>(
  function ChangeSummaryDialog(
    {
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      children,
      onSave,
      title,
      description,
      changes,
      onTakeBack,
      empty,
      size,
      labels,
      ...props
    },
    ref,
  ) {
    const say = { ...defaults, ...labels };
    const [open, setOpen] = useControllableState<
      boolean,
      Parameters<NonNullable<DialogProps["onOpenChange"]>>[1][]
    >({
      value: openProp,
      defaultValue: defaultOpen,
      name: "open",
    });
    const save = useRef<HTMLElement>(null);
    const actions = useRef<{ close: () => void; unmount: () => void } | null>(null);
    /** Set while it saves, when nothing else may close it. */
    const busy = useRef(false);
    /** What is being saved, so that the list stays although the page empties `changes`. */
    const [saved, setSaved] = useState<readonly SummaryChange[] | null>(null);
    const [wasOpen, setWasOpen] = useState(open);
    /** Counts the closings: an answer to an opening that is gone does nothing. */
    const closings = useRef(0);
    useEffect(() => {
      if (!open) return;
      return () => {
        closings.current += 1;
        busy.current = false;
      };
    }, [open]);
    const run = useAsyncAction(async () => {
      const mine = closings.current;
      setSaved(changes);
      busy.current = true;
      try {
        await onSave();
      } catch (error) {
        if (mine === closings.current) setSaved(null);
        throw error;
      } finally {
        if (mine === closings.current) busy.current = false;
      }
      if (mine === closings.current) actions.current?.close();
    });
    if (open !== wasOpen) {
      setWasOpen(open);
      if (open) {
        setSaved(null);
        run.reset();
      }
    }
    const shown = saved ?? changes;
    const none = shown.length === 0;

    return (
      <Dialog
        open={open}
        actionsRef={actions}
        onOpenChange={(next, details) => {
          if (!next && busy.current) {
            details.cancel();
            return;
          }
          onOpenChange?.(next, details);
          if (!details.isCanceled) setOpen(next);
        }}
      >
        {children && <DialogTrigger render={children} />}
        <DialogContent ref={ref} {...props}>
          <DialogHeader>
            <DialogTitle>{title ?? say.title}</DialogTitle>
            {description != null && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          <DialogBody>
            <List
              changes={shown}
              onTakeBack={run.pending ? undefined : onTakeBack}
              empty={empty}
              size={size}
              labels={labels}
              fallback={save}
            />
            {run.error != null && (
              <Alert variant="error" size="sm" className="mt-3">
                <AlertDescription>
                  {run.error instanceof Error && run.error.message ? run.error.message : say.failed}
                </AlertDescription>
              </Alert>
            )}
          </DialogBody>
          <DialogFooter>
            {!none && (
              <DialogClose
                render={<Button variant="outline" disabled={run.pending} focusableWhenDisabled />}
              >
                {say.cancel}
              </DialogClose>
            )}
            <Button
              ref={save}
              loading={run.pending}
              onClick={() => (none ? actions.current?.close() : run.run())}
            >
              {none ? say.close : say.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  },
);
