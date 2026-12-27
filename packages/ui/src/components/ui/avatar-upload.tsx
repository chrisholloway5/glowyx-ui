"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CameraIcon, CropIcon, ImageUpIcon, Trash2Icon, Undo2Icon, XIcon } from "lucide-react";
import {
  type ChangeEvent,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFileDrop } from "../../hooks/use-file-drop.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useObjectUrl } from "../../hooks/use-object-url.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { checkFiles } from "../../lib/file-rules.js";
import { formatBytes } from "../../lib/file-size.js";
import { loadBitmap } from "../../lib/image-export.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import { CircularProgress } from "./circular-progress.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog.js";
import { FormValue, type FormValueField } from "./form-value.js";
import {
  ImageCropper,
  ImageCropperArea,
  type ImageCropperLabels,
  ImageCropperZoom,
  useImageCropper,
} from "./image-cropper.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";

/** Every word the component writes or says. */
export interface AvatarUploadLabels {
  /** The name of the whole, outside of a Field: "Picture of Ada Lovelace". */
  picture: (name: string) => string;
  /** The name of the button: "Change picture of Ada Lovelace". */
  change: (name: string) => string;
  /** The same while there is no picture: "Add a picture of Ada Lovelace". */
  add: (name: string) => string;
  /** Default "Choose a picture". */
  choose: string;
  /** Default "Crop" and "Remove". */
  crop: string;
  remove: string;
  /** Brings a removed picture back. Default "Undo removing". */
  undo: string;
  /** Default "Cancel upload" and "Try again". */
  cancelUpload: string;
  retry: string;
  /** The window for the crop. Default "Crop the picture". */
  cropTitle: string;
  cropDescription: string;
  /** Its buttons. Default "Use picture", "Cancel" and "Close". */
  save: string;
  cancel: string;
  close: string;
  /** The words of the ImageCropper in it. */
  cropper: Partial<ImageCropperLabels>;
  /** Said to screen readers. */
  chosen: string;
  removed: string;
  uploading: string;
  uploaded: string;
  /** What is wrong with a file. The types are short names, such as `["PNG", "JPEG"]`. */
  wrongType: (types: readonly string[]) => string;
  /** With the limit in words: "10 MB". */
  tooLarge: (limit: string) => string;
  empty: string;
  unreadable: string;
  /** With what `onUpload` rejected with. */
  failed: (error: unknown) => string;
}

const english: AvatarUploadLabels = {
  picture: (name) => (name ? `Picture of ${name}` : "Picture"),
  change: (name) => (name ? `Change picture of ${name}` : "Change picture"),
  add: (name) => (name ? `Add a picture of ${name}` : "Add a picture"),
  choose: "Choose a picture",
  crop: "Crop",
  remove: "Remove",
  undo: "Undo removing",
  cancelUpload: "Cancel upload",
  retry: "Try again",
  cropTitle: "Crop the picture",
  cropDescription: "Move it under the frame, and zoom until it fits.",
  save: "Use picture",
  cancel: "Cancel",
  close: "Close",
  cropper: {},
  chosen: "Picture chosen",
  removed: "Picture removed",
  uploading: "Uploading the picture",
  uploaded: "Picture uploaded",
  wrongType: (types) =>
    types.length > 0
      ? `This isn’t a picture we can take. Choose a file of type ${new Intl.ListFormat("en-GB", { type: "disjunction" }).format(types)}.`
      : "This isn’t a picture we can take.",
  tooLarge: (limit) => `This file is too large. Choose one of up to ${limit}.`,
  empty: "This file is empty. Choose another one.",
  unreadable: "This file can’t be read as a picture. Choose another one.",
  failed: () => "The picture wasn’t uploaded.",
};

export interface AvatarUploadOwnProps {
  /** Whose picture it is: for the button's name, and for the initials while there is no picture. */
  personName: string;
  /** The address of the picture there is now. */
  src?: string | null | undefined;
  /**
   * What somebody chose: a file, `null` once they removed the picture, and `undefined` while nothing has
   * changed.
   */
  value?: File | null | undefined;
  /** Default `undefined`. */
  defaultValue?: File | null | undefined;
  /** Called with a file, with `null` for a removed picture, and with `undefined` when that is undone. */
  onValueChange?: ((value: File | null | undefined) => void) | undefined;
  /** A circle for people, a square for companies, teams and apps. Default `"circle"`. */
  shape?: "circle" | "square" | undefined;
  /** 48, 64 or 96px. Default `"2xl"`. */
  size?: "lg" | "xl" | "2xl" | undefined;
  /**
   * `"badge"`: the picture is the button, with a camera in its corner. `"beside"`: buttons with words next
   * to it. Default `"badge"`.
   */
  layout?: "badge" | "beside" | undefined;
  /** Whether people cut the picture to its shape first. Without it the file stays as it is. Default `true`. */
  crop?: boolean | undefined;
  /** How the cropped file is written. Default WebP, at most 512 pixels wide. */
  output?:
    | {
        width?: number | undefined;
        type?: string | undefined;
        /** From 0 to 1. */
        quality?: number | undefined;
      }
    | undefined;
  /** What may be chosen, as an input says it. Default `"image/png,image/jpeg,image/webp"`. */
  accept?: string | undefined;
  /** The most bytes the chosen file may have. Default `10_000_000`. */
  maxSize?: number | undefined;
  /**
   * Sends the file at once. The new picture shows meanwhile; when the promise rejects, the old one comes
   * back with a button to try again. `onProgress` takes a number from 0 to 1.
   */
  onUpload?:
    | ((
        file: File,
        context: { signal: AbortSignal; onProgress: (progress: number) => void },
        // biome-ignore lint/suspicious/noConfusingVoidType: an async function without a return is fine here
      ) => Promise<{ src?: string | undefined } | undefined | void>)
    | undefined;
  /**
   * The name in a form's data. It gets the file, an empty text once the picture was removed, and nothing
   * while it is unchanged. With `onUpload` it gets the address that this gave back.
   */
  name?: string | undefined;
  /** Whether there has to be a picture. Default `false`. */
  required?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** Shows the picture without a way to change it. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks it as wrong. A Field around it does so by itself. Default `false`. */
  invalid?: boolean | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** For the limit in the message about a large file. Default the visitor's own language. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<AvatarUploadLabels> | undefined;
}

export type AvatarUploadProps = AvatarUploadOwnProps &
  Omit<PartProps<"div">, "children" | keyof AvatarUploadOwnProps>;

/** `image/svg+xml` and `.svg` both give `SVG`, once. A pattern such as `image/*` has no name. */
const typeNames = (accept: string) => {
  const names = accept.split(",").flatMap((part) => {
    const name = /^\s*(?:image\/|\.)([a-z0-9]+)/i.exec(part)?.[1];
    if (!name) return [];
    return /^webp$/i.test(name) ? "WebP" : name.toUpperCase().replace(/^JPG$/, "JPEG");
  });
  return [...new Set(names)];
};

/** Whether a script may read the picture. One of another site can be shown, but mostly not be cut. */
function isReadable(src: string): boolean {
  try {
    const { origin, protocol } = new URL(src, document.baseURI);
    return protocol === "data:" || protocol === "blob:" || origin === location.origin;
  } catch {
    return false;
  }
}

interface Problem {
  text: string;
  /** What to send again. */
  file?: File | undefined;
}

type Action = "choose" | "crop" | "undo" | "remove";
const icons = { choose: ImageUpIcon, crop: CropIcon, undo: Undo2Icon, remove: Trash2Icon };

const badges = {
  lg: "-end-1 -bottom-1 size-5.5 [&_svg]:size-3",
  xl: "-end-0.5 -bottom-0.5 size-6.5 [&_svg]:size-3.5",
  "2xl": "end-0 bottom-0 size-8 [&_svg]:size-4",
} as const;

/** Their words take a second line where there is little room, or with large text. */
const buttonClasses =
  "h-auto min-h-(--glowyx-button-height-sm,var(--glowyx-control-sm,--spacing(8))) max-w-full whitespace-normal py-1";
const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/**
 * Shows a profile picture and lets its owner choose, crop, replace or remove it. In a form it is a
 * control that holds the file; with `onUpload` it sends the file by itself.
 */
export const AvatarUpload = forwardRef<HTMLElement, AvatarUploadProps>(function AvatarUpload(
  {
    personName,
    src,
    value: valueProp,
    defaultValue,
    onValueChange,
    shape = "circle",
    size = "2xl",
    layout = "badge",
    crop = true,
    output,
    accept = "image/png,image/jpeg,image/webp",
    maxSize = 10_000_000,
    onUpload,
    name,
    required = false,
    disabled = false,
    readOnly = false,
    invalid = false,
    form,
    locale,
    labels: ownLabels,
    ...props
  },
  forwardedRef,
) {
  const labels = { ...english, ...ownLabels };
  const root = useRef<HTMLElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const chooser = useRef<HTMLInputElement>(null);
  const save = useRef<HTMLButtonElement>(null);
  const merged = useMergedRefs<HTMLElement>(forwardedRef, root);
  const { key, ref } = useFormReset<HTMLElement>(merged);
  const errorId = useId();
  const { announce, region } = useAnnounce({ delay: 100 });

  const [own, setOwn] = useState(defaultValue);
  /** What a cropped file was cut from, so that it can be cut anew. */
  const [cut, setCut] = useState<{ file: File; from: File | string } | null>(null);
  const [sent, setSent] = useState<{ file: File; src: string | undefined } | null>(null);
  const [job, setJob] = useState<{ file: File; progress: number | null } | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [undo, setUndo] = useState<{ value: File | undefined } | null>(null);
  const [cropping, setCropping] = useState<File | string>("");
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [seen, setSeen] = useState({ key, valueProp, src });
  if (seen.key !== key || seen.valueProp !== valueProp || seen.src !== src) {
    setSeen({ key, valueProp, src });
    if (seen.key !== key) {
      setOwn(defaultValue);
      setProblem(null);
      setUndo(null);
      setJob(null);
    } else if (
      valueProp === undefined &&
      (seen.valueProp !== undefined || (own === null ? !src : own && own === sent?.file))
    ) {
      // The owner says that nothing is changed any more, or has taken the change into `src`.
      setOwn(undefined);
    }
  }
  const value = valueProp === undefined ? own : valueProp;
  /** Stable: by the end of an upload the page may have passed another handler. */
  const setValue = useStableCallback((next: File | null | undefined) => {
    setOwn(next);
    onValueChange?.(next);
  });
  const isSent = !!value && value === sent?.file;
  /** What there is, without what is still on its way. */
  const picture = value === null ? null : (value ?? src) || null;
  const url = useObjectUrl(job?.file ?? picture);

  const upload = useRef<AbortController | null>(null);
  /** Counts the choices, so that a slow one doesn't come after a quick one. */
  const turn = useRef(0);
  const stop = useStableCallback(() => {
    turn.current++;
    upload.current?.abort();
    upload.current = null;
  });
  // With a reset of the form around it, and when it goes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: key says that the form was reset
  useEffect(() => stop, [key, stop]);

  const refuse = (text: string, file?: File) => {
    setProblem({ text, file });
    announce(text);
  };

  const send = async (file: File) => {
    stop();
    setProblem(null);
    setUndo(null);
    if (!onUpload) {
      setValue(file);
      announce(labels.chosen);
      return;
    }
    const controller = new AbortController();
    upload.current = controller;
    const isOn = () => upload.current === controller;
    setJob({ file, progress: null });
    announce(labels.uploading);
    let address: string | undefined;
    let failure: { error: unknown } | undefined;
    try {
      const onProgress = (progress: number) => {
        if (isOn()) setJob({ file, progress });
      };
      const answer = await onUpload(file, { signal: controller.signal, onProgress });
      address = answer?.src;
    } catch (error) {
      failure = { error };
    }
    if (!isOn()) return;
    upload.current = null;
    setJob(null);
    if (failure) {
      refuse(labels.failed(failure.error), file);
      return;
    }
    setSent({ file, src: address });
    announce(labels.uploaded);
    // Last, and not within the try: what goes wrong in the page's own code is no failed upload.
    setValue(file);
  };

  const startCrop = (from: File | string) => {
    setCropping(from);
    setIsOpen(true);
  };
  const take = useStableCallback(async (file: File) => {
    if (chooser.current?.matches(":disabled")) return;
    // An upload goes on until this file is known to be a better one.
    const mine = ++turn.current;
    setProblem(null);
    const wrong = checkFiles([file], { accept, maxSize }).refused[0]?.problem;
    if (wrong === "too-large") refuse(labels.tooLarge(formatBytes(maxSize, { locale })));
    else if (wrong === "too-small") refuse(labels.empty);
    else if (wrong) refuse(labels.wrongType(typeNames(accept)));
    if (wrong) return;
    try {
      // Read, since a name and a type can say anything.
      (await loadBitmap(file)).close();
    } catch {
      if (turn.current === mine) refuse(labels.unreadable);
      return;
    }
    if (turn.current !== mine) return;
    if (crop) startCrop(file);
    else send(file);
  });

  const { over, fits } = useFileDrop(root, {
    onFiles: (files, { refused }) => {
      const file = files[0] ?? refused[0];
      if (file) take(file);
    },
    accept,
    multiple: false,
    paste: true,
    enabled: !disabled && !readOnly,
  });

  // The file takes the place of its name while the form is read: an input that a script fills can't hold
  // one in every browser.
  const file = value && !isSent ? value : null;
  const onFormData = useStableCallback((event: Event) => {
    const checked = root.current?.nextElementSibling as HTMLInputElement | null | undefined;
    const hidden = checked?.nextElementSibling;
    if (!file || !hidden?.matches("input[type=hidden]") || checked?.form !== event.target) return;
    const { formData } = event as FormDataEvent;
    const { name } = hidden as HTMLInputElement;
    const all = formData.getAll(name);
    const at = all.indexOf(file.name);
    formData.delete(name);
    all.forEach((each, i) => {
      if (i === at) formData.append(name, file);
      else formData.append(name, each as string);
    });
  });
  useEffect(() => {
    const tree = root.current?.getRootNode() ?? document;
    tree.addEventListener("formdata", onFormData, true);
    return () => tree.removeEventListener("formdata", onFormData, true);
  }, [onFormData]);

  const hydrated = useHydrated();
  const source = value ? (cut?.file === value ? cut.from : value) : value === null ? null : src;
  const canCrop =
    crop && !!source && (typeof source !== "string" || (hydrated && isReadable(source)));
  const actions: Action[] = ["choose"];
  if (canCrop) actions.push("crop");
  if (undo && value === null) actions.push("undo");
  if (picture) actions.push("remove");
  const act = (action: Action) => {
    if (action === "choose") chooser.current?.click();
    else if (action === "crop" && source) startCrop(source);
    else if (action === "undo") {
      setValue(undo?.value);
      setUndo(null);
    } else if (action === "remove") {
      stop();
      setProblem(null);
      // What is sent at once is gone from the server by now.
      setUndo(onUpload ? null : { value: value ?? undefined });
      setValue(null);
      announce(labels.removed);
    }
  };
  const cancelUpload = () => {
    stop();
    setJob(null);
    announce("");
  };

  // One button may take another's place, and the focus stays with the work.
  useFocusHandover(root, `${!!job} ${!!problem} ${actions}`, () => main.current);

  const draw = (field: FormValueField) => {
    const isWrong = field.invalid || invalid || !!problem;
    const describedBy =
      [field["aria-describedby"], problem && errorId].filter(Boolean).join(" ") || undefined;
    const hasButtons = layout === "beside" && !readOnly;
    const isButton = layout === "badge" && !readOnly;
    const avatar = (
      <Avatar
        size={size}
        shape={shape}
        aria-hidden={isButton || undefined}
        className={cn(isButton && field.disabled && "opacity-50")}
      >
        <AvatarImage src={url} alt={isButton ? "" : personName} />
        <AvatarFallback>{initialsOf(personName)}</AvatarFallback>
      </Avatar>
    );
    const corners = shape === "circle" ? "rounded-full" : "rounded-[25%]";

    return (
      <Root
        {...props}
        ref={ref}
        field={field}
        name={props["aria-label"] ?? labels.picture(personName)}
        describedBy={readOnly ? describedBy : undefined}
        data-layout={layout}
        data-size={size}
        data-shape={shape}
        data-invalid={isWrong ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        data-uploading={job ? "" : undefined}
      >
        <div data-slot="avatar-upload-row" className="flex min-w-0 flex-wrap items-center gap-4">
          <span
            data-slot="avatar-upload-picture"
            data-over={over ? (fits === false ? "wrong" : "") : undefined}
            className={cn(
              "relative isolate flex shrink-0 outline-offset-3",
              corners,
              isWrong &&
                "not-has-focus-visible:outline-2 not-has-focus-visible:outline-destructive",
              "data-over:outline-2 data-over:outline-primary data-over:outline-dashed data-[over=wrong]:outline-destructive",
            )}
          >
            {avatar}
            {/* Above the picture and not around it: whoever speaks to their computer would take the
                initials for the button's name. */}
            {isButton ? (
              <Trigger
                ref={main}
                className={cn(
                  "absolute inset-0 cursor-(--glowyx-cursor-action,pointer) focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
                  corners,
                )}
                label={
                  job
                    ? labels.cancelUpload
                    : picture
                      ? labels.change(personName)
                      : labels.add(personName)
                }
                describedBy={describedBy}
                disabled={field.disabled}
                onPress={job ? cancelUpload : () => act("choose")}
                menu={
                  !job && actions.length > 1
                    ? actions.map((action) => {
                        const Icon = icons[action];
                        return (
                          <MenuItem
                            key={action}
                            variant={action === "remove" ? "destructive" : "default"}
                            onClick={() => act(action)}
                          >
                            <Icon aria-hidden="true" />
                            {labels[action]}
                          </MenuItem>
                        );
                      })
                    : undefined
                }
              >
                <span
                  aria-hidden="true"
                  data-slot="avatar-upload-badge"
                  className={cn(
                    "absolute z-1 flex items-center justify-center rounded-full border border-border bg-card text-card-foreground shadow-sm transition-colors duration-150 motion-reduce:transition-none [button:hover:not(:disabled)>&]:bg-muted [button:disabled>&]:text-muted-foreground/60 forced-colors:border-[ButtonText] forced-colors:[button:disabled>&]:border-[GrayText] forced-colors:[button:disabled>&]:text-[GrayText]",
                    badges[size],
                  )}
                >
                  {job ? <XIcon /> : <CameraIcon />}
                </span>
              </Trigger>
            ) : null}
            {job ? (
              <Progress label={labels.uploading} value={job.progress} shape={shape} size={size} />
            ) : null}
          </span>
          {hasButtons ? (
            <div data-slot="avatar-upload-actions" className="flex min-w-0 flex-wrap gap-2">
              {job ? (
                <Button
                  ref={main}
                  variant="outline"
                  size="sm"
                  className={buttonClasses}
                  onClick={cancelUpload}
                >
                  {labels.cancelUpload}
                </Button>
              ) : (
                actions.map((action) => (
                  <Button
                    key={action}
                    ref={action === "choose" ? main : undefined}
                    variant={action === "choose" ? "outline" : "ghost"}
                    size="sm"
                    className={buttonClasses}
                    disabled={field.disabled}
                    aria-describedby={action === "choose" ? describedBy : undefined}
                    onClick={() => act(action)}
                  >
                    {labels[action]}
                  </Button>
                ))
              )}
            </div>
          ) : null}
        </div>
        {problem ? (
          <div
            data-slot="avatar-upload-problem"
            className="flex max-w-xs flex-wrap items-center gap-x-2 gap-y-1 text-sm"
          >
            <p
              id={errorId}
              data-slot="avatar-upload-error"
              className="min-w-0 text-destructive wrap-break-word"
            >
              {problem.text}
            </p>
            {problem.file ? (
              <Button
                variant="outline"
                size="sm"
                className={buttonClasses}
                disabled={field.disabled}
                onClick={() => problem.file && send(problem.file)}
              >
                {labels.retry}
              </Button>
            ) : null}
          </div>
        ) : null}
        <input
          ref={chooser}
          type="file"
          data-slot="avatar-upload-input"
          accept={accept}
          form={form}
          disabled={field.disabled || readOnly}
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            const chosen = event.currentTarget.files?.[0];
            // So that the same file can be chosen again.
            event.currentTarget.value = "";
            if (chosen) take(chosen);
          }}
        />
        {region}
      </Root>
    );
  };

  return (
    <>
      <FormValue
        value={value ? (isSent ? (sent.src ?? null) : value.name) : value === null ? "" : null}
        name={name}
        required={required && !picture}
        disabled={disabled}
        readOnly={readOnly}
        form={form}
        focusRef={main}
      >
        {draw}
      </FormValue>
      {/* In a field of its own, or the zoom would take the name of the Field around it, and answer for
          the picture when the form is checked. */}
      <BaseField.Root render={contentsOnly}>
        <Dialog
          open={isOpen}
          onOpenChange={(next, details) => {
            // The file is nearly there. Closed now, it would come to nothing.
            if (!next && isSaving) details.cancel();
            else setIsOpen(next);
          }}
        >
          <DialogContent size="sm" closeLabel={labels.close} initialFocus={save} finalFocus={main}>
            <ImageCropper
              src={cropping}
              shape={shape === "circle" ? "circle" : "rectangle"}
              defaultRatio={1}
              labels={labels.cropper}
            >
              <DialogHeader>
                <DialogTitle>{labels.cropTitle}</DialogTitle>
                <DialogDescription>{labels.cropDescription}</DialogDescription>
              </DialogHeader>
              <ImageCropperArea className="aspect-square" />
              <ImageCropperZoom />
              <Save
                button={save}
                labels={labels}
                output={output}
                isBusy={isSaving}
                onBusyChange={setIsSaving}
                onSave={(file) => {
                  setCut({ file, from: cropping });
                  setIsOpen(false);
                  send(file);
                }}
              />
            </ImageCropper>
          </DialogContent>
        </Dialog>
      </BaseField.Root>
    </>
  );
});

type RootProps = PartProps<"div"> & {
  field: FormValueField;
  name: string;
  describedBy: string | undefined;
};

/** The element around it all, which its Field names, or else the person. */
const Root = forwardRef<HTMLElement, RootProps>(function Root(
  { field, name, describedBy, ...props },
  ref,
) {
  const labelledBy = props["aria-label"] ? undefined : field["aria-labelledby"];
  return usePart(
    "div",
    "avatar-upload",
    "relative flex w-fit min-w-0 max-w-full flex-col gap-2",
    props,
    ref,
    {
      role: "group",
      id: field.id,
      "aria-labelledby": labelledBy,
      "aria-label": labelledBy ? undefined : name,
      "aria-describedby": describedBy,
      "data-disabled": field.disabled ? "" : undefined,
      onFocus: field.onFocus,
      onBlur: field.onBlur,
    },
  );
});

interface TriggerProps {
  className: string;
  label: string;
  describedBy: string | undefined;
  disabled: boolean;
  onPress: () => void;
  /** What it opens. Without that a press does the only thing there is to do. */
  menu: ReactNode;
  children: ReactNode;
}

/** The picture as a button. */
const Trigger = forwardRef<HTMLButtonElement, TriggerProps>(function Trigger(
  { className, label, describedBy, disabled, onPress, menu, children },
  ref,
): ReactElement {
  const shared = {
    ref: ref as Ref<HTMLButtonElement>,
    disabled,
    "aria-label": label,
    "aria-describedby": describedBy,
    "data-slot": "avatar-upload-button",
    className,
  };
  if (!menu) {
    return (
      <button type="button" {...shared} onClick={onPress}>
        {children}
      </button>
    );
  }
  return (
    <Menu>
      <MenuTrigger {...shared}>{children}</MenuTrigger>
      <MenuContent align="end">{menu}</MenuContent>
    </Menu>
  );
});

/** Around a round picture, and on a square one, whose corners a ring wouldn't follow. */
function Progress({
  label,
  value,
  shape,
  size,
}: {
  label: string;
  value: number | null;
  shape: "circle" | "square";
  size: "lg" | "xl" | "2xl";
}) {
  const percent = value === null || Number.isNaN(value) ? null : Math.round(value * 100);
  return (
    <span
      data-slot="avatar-upload-progress"
      className={cn(
        "pointer-events-none absolute",
        shape === "circle"
          ? "-inset-1.5 -z-1"
          : "inset-0 flex items-center justify-center rounded-[inherit] bg-background/75",
      )}
    >
      <CircularProgress
        aria-label={label}
        value={percent}
        thickness="thin"
        size={shape === "circle" ? "xl" : size === "2xl" ? "md" : "sm"}
        className={shape === "circle" ? "w-full" : undefined}
      />
    </span>
  );
}

interface SaveProps {
  button: Ref<HTMLButtonElement>;
  labels: AvatarUploadLabels;
  output: AvatarUploadOwnProps["output"];
  isBusy: boolean;
  onBusyChange: (isBusy: boolean) => void;
  onSave: (file: File) => void;
}

/** The foot of the window: only in the cropper is it known what was chosen. */
function Save({ button, labels, output, isBusy, onBusyChange, onSave }: SaveProps) {
  const { getFile, status, crop } = useImageCropper();
  const [hasFailed, setHasFailed] = useState(false);
  const save = async () => {
    onBusyChange(true);
    setHasFailed(false);
    try {
      const { width = 512, type = "image/webp", quality } = output ?? {};
      // Never more pixels than there are: they would only make the file larger.
      onSave(await getFile({ width: Math.min(width, crop?.width ?? width), type, quality }));
    } catch {
      setHasFailed(true);
    } finally {
      onBusyChange(false);
    }
  };
  return (
    <>
      {hasFailed ? (
        <p role="alert" data-slot="avatar-upload-error" className="text-destructive text-sm">
          {labels.unreadable}
        </p>
      ) : null}
      <DialogFooter>
        <DialogClose disabled={isBusy} render={<Button variant="outline" />}>
          {labels.cancel}
        </DialogClose>
        {/* The first to have the focus, also while the picture loads: most pictures are right as they are. */}
        <Button
          ref={button}
          loading={isBusy}
          disabled={status !== "loaded"}
          focusableWhenDisabled
          onClick={save}
        >
          {labels.save}
        </Button>
      </DialogFooter>
    </>
  );
}
