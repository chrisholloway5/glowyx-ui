"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { EraserIcon, PenLineIcon, UndoIcon, UploadIcon, XIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  forwardRef,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAttach } from "../../hooks/use-attach.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldLook, type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { observeSize, type SizeEntry } from "../../lib/observe-size.js";
import {
  type InkStroke,
  inkBox,
  linePath,
  startLine,
  strokeLength,
  strokePath,
} from "../../lib/signature-ink.js";
import {
  drawnPicture,
  photoPicture,
  pictureSize,
  pictureToBlob,
  pngAddress,
  svgAddress,
  writtenPicture,
} from "../../lib/signature-picture.js";
import { Button } from "./button.js";
import { FormValue, type FormValueField } from "./form-value.js";
import { IconButton } from "./icon-button.js";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.js";

export type SignatureMode = "draw" | "type" | "upload";

/** Plain JSON, to store and to hand back as `value`. */
export interface Signature {
  type: SignatureMode;
  /** The picture, cut to the ink: dark on nothing. It needs no font and no style of the page. */
  svg: string;
  /** What was typed. */
  name?: string | undefined;
}

export interface SignatureBlobOptions {
  /** In pixels. The height follows. Default: three times the size it was drawn at. */
  width?: number | undefined;
  /** A CSS colour behind the ink. Default: none, and white for a JPEG. */
  background?: string | undefined;
}

/** What `actionsRef` gives. */
export interface SignaturePadHandle {
  /** The signature as a file, or `null` without one. Default type `"image/png"`. */
  toBlob: (type?: string, options?: SignatureBlobOptions) => Promise<Blob | null>;
  /** Takes the signature away. */
  clear: () => void;
  /** Takes back the last stroke. */
  undo: () => void;
}

/** The words the pad writes itself. */
export interface SignaturePadLabels {
  /** Names the pad where no label does. Default `"Signature"`. */
  pad: string;
  /** Names the choice between the ways to sign. Default `"How to sign"`. */
  modes: string;
  draw: string;
  type: string;
  upload: string;
  /** Stands on the line until the first stroke. Default `"Sign here"`. */
  hint: string;
  /** The name of the drawing area while it is empty. Default `"Signature, empty"`. */
  empty: string;
  /** Its name with a signature in it, and what was typed. Default `"Signature of Ada Lovelace"`. */
  signed: (name: string | undefined) => string;
  /** The name of the field to type in. Default `"Your name as your signature"`. */
  name: string;
  /** Stands on the line until something is typed. Default `"Your name"`. */
  nameHint: string;
  undo: string;
  clear: string;
  /** The button for the next of several `typedFonts`. Default `"Another handwriting"`. */
  font: string;
  /** Said when a stroke was taken back. */
  undone: string;
  /** Said when the pad was cleared. */
  cleared: string;
  /** The button for a file. Default `"Choose a picture"`. */
  choose: string;
  /** What kind of picture, below that button. */
  photo: string;
  /** Said while a picture is read. */
  reading: string;
  /** Shown when a picture holds no ink. */
  noInk: string;
  /** Shown when a file can't be read. */
  unreadable: string;
}

const english: SignaturePadLabels = {
  pad: "Signature",
  modes: "How to sign",
  draw: "Draw",
  type: "Type",
  upload: "Upload",
  hint: "Sign here",
  empty: "Signature, empty",
  signed: (name) => (name ? `Signature of ${name}` : "Signature, signed"),
  name: "Your name as your signature",
  nameHint: "Your name",
  undo: "Undo last stroke",
  clear: "Clear",
  font: "Another handwriting",
  undone: "Last stroke undone",
  cleared: "Signature cleared",
  choose: "Choose a picture",
  photo: "Dark ink on white paper. You can also drop it here.",
  reading: "Reading the picture",
  noInk: "We found no signature in this picture. Take one of dark ink on white paper.",
  unreadable: "This file can't be read. Take a photo as JPEG or PNG.",
};

/** Hands that most computers and phones have, for an app that brings none of its own. */
const systemHands = [
  '"Dancing Script", "Snell Roundhand", "Segoe Script", "Apple Chancery", "Z003", cursive',
];

/** A stroke shorter than this, in pixels, is a slip of the finger and no signature. */
const SHORTEST = 24;
/** So long after a pen a touch is taken for the hand that holds it, in milliseconds. */
const PALM = 2000;
/** Where the line stands, as a share of the height. */
const LINE = 0.72;
/** No name is longer. A page of text pasted here would need a picture no browser can paint. */
const LONGEST_NAME = 200;

/** What there is in each mode, so that a look at another one costs nothing. */
interface Drafts {
  strokes: readonly InkStroke[];
  name: string;
  /** Which of `typedFonts`. */
  font: number;
  pictures: Partial<Record<SignatureMode, Signature>>;
  /** The picture we gave last. Another one in `value` comes from the owner. */
  given: string | undefined;
}

const draftsOf = (value: Signature | null): Drafts => ({
  strokes: [],
  name: "",
  font: 0,
  pictures: value ? { [value.type]: value } : {},
  given: value?.svg,
});

interface Pad {
  field: FormValueField;
  required: boolean;
  readOnly: boolean;
  modes: readonly SignatureMode[];
  mode: SignatureMode;
  setMode: (mode: SignatureMode) => void;
  drafts: Drafts;
  /** The picture of this mode, when it isn't made from strokes or a name that are still here. */
  picture: Signature | undefined;
  penColor: string;
  penWidth: number;
  typedFonts: readonly string[];
  size: FieldSize;
  height: number | undefined;
  variant: FieldLook;
  labels: SignaturePadLabels;
  input: RefObject<HTMLInputElement>;
  problem: string | null;
  busy: boolean;
  draw: (stroke: InkStroke) => void;
  write: (name: string, font: number) => void;
  read: (file: File | undefined) => void;
  undo: () => void;
  clear: () => void;
}

const PadContext = createContext<Pad | null>(null);

function usePad(part: string): Pad {
  const pad = useContext(PadContext);
  if (!pad) throw new Error(`Glowyx UI: ${part} has to stand in a SignaturePad.`);
  return pad;
}

export interface SignaturePadOwnProps {
  /**
   * The signature, when you keep it yourself. `null` is none. Without `onValueChange` the pad only
   * shows it, as `readOnly` does.
   */
  value?: Signature | null | undefined;
  /** The signature at the start, and after a reset of the form. */
  defaultValue?: Signature | null | undefined;
  /** Runs after each stroke, letter and file, and with `null` when nothing is left that counts. */
  onValueChange?: ((value: Signature | null) => void) | undefined;
  /**
   * The ways to sign, the first one open. Keep `"type"` among them: nobody can draw with a keyboard.
   * Default `["draw", "type"]`.
   */
  modes?: readonly SignatureMode[] | undefined;
  /** The name under which a form sends the picture, as a data address. */
  name?: string | undefined;
  /** The name under which a form sends what was typed. */
  typedName?: string | undefined;
  /** What a form sends. Default `"svg"`. */
  format?: "svg" | "png" | undefined;
  /**
   * The ink. The default follows the text on the screen and is near black in the picture. Any other
   * is the same in both: name it so that it means the same everywhere, as `#1d4ed8` does.
   */
  penColor?: string | undefined;
  /** How wide a line is on average, in pixels. Default `2.5`. */
  penWidth?: number | undefined;
  /**
   * The handwriting of a typed name, as `font-family`. With several, a button changes between them.
   * Default: a script font of the computer.
   */
  typedFonts?: readonly string[] | undefined;
  /** The height of the area: 140, 180 or 240px, and of the controls. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Another height of the area, in pixels. */
  height?: number | undefined;
  /**
   * A border, a soft fill, or nothing but the line. Default `"outline"`, or what a
   * `FieldVariantProvider` around it says.
   */
  variant?: FieldVariant | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Shows the signature, and lets nobody change it. Default `false`. */
  readOnly?: boolean | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Gives `toBlob`, `clear` and `undo` to your own buttons. */
  actionsRef?: Ref<SignaturePadHandle> | undefined;
  /** The words, for another language. */
  labels?: Partial<SignaturePadLabels> | undefined;
  /** The parts in another order. Default: the modes above the area, with its buttons in the corner. */
  children?: ReactNode | undefined;
}

export type SignaturePadProps = SignaturePadOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof SignaturePadOwnProps>;

/**
 * Takes a signature by finger, pen or mouse, as a typed name, or from a photo. `ref`, `className` and
 * every other prop go to the group around it.
 */
export const SignaturePad = forwardRef<HTMLDivElement, SignaturePadProps>(function SignaturePad(
  {
    value,
    defaultValue = null,
    onValueChange,
    modes = ["draw", "type"],
    name,
    typedName,
    format = "svg",
    penColor = "currentColor",
    penWidth = 2.5,
    typedFonts = systemHands,
    size = "md",
    height,
    variant,
    required = false,
    disabled = false,
    readOnly: ownReadOnly = false,
    form,
    actionsRef,
    labels: ownLabels,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, forwardedRef);
  const { key, ref } = useFormReset(merged);
  const [current, setCurrent] = useResetValue(key, value, defaultValue);
  const [drafts, setDrafts] = useState(() => draftsOf(current));
  const firstMode = modes[0] ?? "draw";
  const [ownMode, setOwnMode] = useState<SignatureMode>(current?.type ?? firstMode);
  // A signature may have come in a way that isn't offered here. It stays until it is cleared.
  const mode = modes.includes(ownMode) || drafts.pictures[ownMode] ? ownMode : firstMode;
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inherited = useContext(FieldVariantContext);
  const hydrated = useHydrated();
  // Ink that its owner never hears of would be on the pad and not in the value.
  const isFixed = value !== undefined && !onValueChange;
  const readOnly = ownReadOnly || isFixed;
  const labels = { ...english, ...ownLabels };
  const { announce, region } = useAnnounce({ delay: 100 });
  const input = useRef<HTMLInputElement>(null);

  // A signature from the owner or a reset takes the place of whatever is on the pad.
  const [seen, setSeen] = useState({ key, svg: current?.svg });
  if (seen.key !== key || seen.svg !== current?.svg) {
    setSeen({ key, svg: current?.svg });
    if (seen.key !== key || current?.svg !== drafts.given) {
      setDrafts(draftsOf(current));
      setOwnMode(current?.type ?? (seen.key === key ? mode : firstMode));
      setProblem(null);
    }
  }

  const give = (next: Drafts, way: SignatureMode, picture: Signature | null) => {
    if (isFixed) return;
    const pictures = { ...next.pictures, [way]: picture ?? undefined };
    setDrafts({ ...next, pictures, given: picture?.svg });
    setProblem(null);
    if (picture?.svg === current?.svg) return;
    setCurrent(picture);
    onValueChange?.(picture);
  };

  const redraw = (strokes: readonly InkStroke[]) => {
    const counts = strokes.some((stroke) => strokeLength(stroke) >= SHORTEST);
    const svg = counts ? drawnPicture(strokes, penColor) : null;
    give({ ...drafts, strokes }, "draw", svg === null ? null : { type: "draw", svg });
  };

  const paint = (typed: string, font: number) => {
    const element = input.current;
    const written = typed.trim();
    // As the browser resolves it, since a picture knows no variable of the page.
    if (element) element.style.fontFamily = typedFonts[font] ?? "";
    const family = element ? getComputedStyle(element).fontFamily : (typedFonts[font] ?? "cursive");
    const svg = written && writtenPicture(written, family, penColor);
    give(
      { ...drafts, name: typed, font },
      "type",
      svg ? { type: "type", svg, name: written } : null,
    );
    return family;
  };
  /** Paints the name again if nothing has happened since. */
  const paintAgain = useStableCallback((typed: string, font: number) => {
    if (!input.current) return;
    if (drafts.name === typed && drafts.font === font && mode === "type") paint(typed, font);
  });
  const write = (typed: string, font: number) => {
    const family = paint(typed, font);
    const sample = `48px ${family}`;
    const { fonts } = document;
    if (!typed.trim() || !fonts?.check || fonts.check(sample, typed)) return;
    // Until the font is here, the picture has the one that stands in for it.
    fonts.load(sample, typed).then(
      () => paintAgain(typed, font),
      () => {},
    );
  };

  // What is on the screen has another colour now, and the picture has to say the same.
  const repaint = useStableCallback(() => {
    if (mode === "draw" && drafts.strokes.length > 0) redraw(drafts.strokes);
    if (mode === "type" && drafts.name) paint(drafts.name, drafts.font);
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: the other way to sign waits for its turn
  useEffect(() => repaint(), [penColor, mode, repaint]);

  /** Only the last file counts, and none once somebody has cleared the pad or gone elsewhere. */
  const reading = useRef(0);
  const stopReading = useCallback(() => {
    reading.current++;
    setBusy(false);
  }, []);
  // A reset, a signature from the owner, or the pad has gone.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `seen` says that there is another one
  useEffect(() => stopReading, [seen, stopReading]);
  const keepPhoto = useStableCallback((turn: number, svg: string | null, sorry: string) => {
    if (turn !== reading.current) return;
    setBusy(false);
    if (svg === null) {
      setProblem(sorry);
      return;
    }
    give(drafts, "upload", { type: "upload", svg });
    announce(labels.signed(undefined));
  });
  const read = (file: File | undefined) => {
    if (!file) return;
    const turn = ++reading.current;
    setBusy(true);
    setProblem(null);
    announce(labels.reading);
    photoPicture(file, penColor).then(
      (svg) => keepPhoto(turn, svg, labels.noInk),
      () => keepPhoto(turn, null, labels.unreadable),
    );
  };

  const undo = () => {
    if (mode !== "draw" || drafts.strokes.length === 0) return;
    redraw(drafts.strokes.slice(0, -1));
    announce(labels.undone);
  };
  const clear = () => {
    stopReading();
    give({ ...drafts, ...(mode === "draw" ? { strokes: [] } : { name: "" }) }, mode, null);
    announce(labels.cleared);
  };
  const setMode = (next: SignatureMode) => {
    stopReading();
    setOwnMode(next);
    give(drafts, next, drafts.pictures[next] ?? null);
  };

  useImperativeHandle(actionsRef, () => ({
    toBlob: async (type, options) => (current ? pictureToBlob(current.svg, type, options) : null),
    clear,
    undo,
  }));

  /** The name when one types, else the whole group: the next Tab leads to the ways to sign. */
  const focus = useMemo<RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return input.current ?? root.current;
      },
    }),
    [],
  );
  // The button for a file goes when there is a picture, and the one that clears it goes with it.
  useFocusHandover(root, drafts, () => focus.current);

  // With a canvas, which a server doesn't have.
  const png = useMemo(
    () => (hydrated && format === "png" && current ? pngAddress(current.svg) : null),
    [hydrated, format, current],
  );
  const rebuilt = mode === "draw" ? drafts.strokes.length > 0 : mode === "type" && drafts.name;

  return (
    <FormValue
      value={current && (png ?? svgAddress(current.svg))}
      name={name}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
      form={form}
      focusRef={focus}
    >
      {(field) => (
        <PadContext.Provider
          value={{
            ...{ field, required, readOnly, modes, mode, setMode, drafts },
            ...{ penColor, penWidth, typedFonts, size, height, labels, problem, busy },
            ...{ draw: (stroke: InkStroke) => redraw([...drafts.strokes, stroke]) },
            ...{ write, read, undo, clear },
            input: input as RefObject<HTMLInputElement>,
            picture: rebuilt ? undefined : drafts.pictures[mode],
            variant: variant ?? inherited,
          }}
        >
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would need a legend, and a Field has a label */}
          <div
            ref={ref}
            id={field.id}
            role="group"
            tabIndex={-1}
            aria-label={field["aria-labelledby"] ? undefined : labels.pad}
            aria-labelledby={field["aria-labelledby"]}
            aria-describedby={field["aria-describedby"]}
            data-slot="signature-pad"
            data-mode={mode}
            data-size={size}
            data-invalid={field.invalid ? "" : undefined}
            data-disabled={field.disabled ? "" : undefined}
            data-readonly={readOnly ? "" : undefined}
            className={cn(
              "group/signature-pad relative flex w-full min-w-0 flex-col gap-2 focus-visible:outline-hidden",
              className,
            )}
            {...props}
            onFocus={(event) => {
              props.onFocus?.(event);
              field.onFocus(event);
            }}
            onBlur={(event) => {
              props.onBlur?.(event);
              field.onBlur(event);
            }}
          >
            {children ?? (
              <>
                <SignaturePadModes />
                <SignaturePadCanvas />
                <SignaturePadType />
                <SignaturePadUpload />
              </>
            )}
            {region}
            {typedName && current?.name && (
              <input
                type="hidden"
                name={typedName}
                value={current.name}
                disabled={field.disabled}
                form={form}
              />
            )}
          </div>
        </PadContext.Provider>
      )}
    </FormValue>
  );
});

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

export type SignaturePadModesProps = Omit<
  ComponentPropsWithoutRef<typeof SegmentedControl>,
  "value" | "defaultValue" | "onValueChange" | "children"
>;

/** The choice between the ways to sign. It draws nothing when there is only one. */
export const SignaturePadModes = forwardRef<HTMLDivElement, SignaturePadModesProps>(
  function SignaturePadModes(props, ref) {
    const { modes, mode, setMode, readOnly, labels, size, field } = usePad("SignaturePadModes");
    if (readOnly || modes.length < 2) return null;
    return (
      // Only the picture is the Field's answer, and not the way it came about.
      <BaseField.Root disabled={field.disabled} render={contentsOnly}>
        <SegmentedControl<SignatureMode>
          ref={ref}
          data-slot="signature-pad-modes"
          aria-label={labels.modes}
          size={size}
          {...props}
          value={mode}
          onValueChange={setMode}
        >
          {modes.map((one) => (
            <SegmentedControlItem key={one} value={one}>
              {labels[one]}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </BaseField.Root>
    );
  },
);

const heights = {
  sm: "h-(--glowyx-signature-pad-height,--spacing(35))",
  md: "h-(--glowyx-signature-pad-height,--spacing(45))",
  lg: "h-(--glowyx-signature-pad-height,--spacing(60))",
};

/** The area one signs in, with its line. */
function Frame({
  area,
  line = true,
  children,
  className,
  style,
  forwardedRef,
  ...props
}: ComponentPropsWithoutRef<"div"> & {
  /** Its data-slot. */
  area: string;
  line?: boolean | undefined;
  forwardedRef: Ref<HTMLDivElement>;
}) {
  const { variant, size, height, readOnly, field, picture, labels, penColor } = usePad("Its area");
  const natural = pictureSize(picture?.svg ?? "");
  const mask = picture && `url("${svgAddress(picture.svg)}")`;
  return (
    <div
      ref={forwardedRef}
      data-slot={area}
      data-variant={variant}
      data-readonly={readOnly ? "" : undefined}
      className={cn(
        "relative isolate overflow-hidden",
        fieldClasses.box,
        fieldClasses.area,
        fieldVariants[variant],
        "rounded-(--glowyx-signature-pad-radius,var(--glowyx-radius-field,--theme(--radius-md)))",
        heights[size],
        "group-focus-visible/signature-pad:outline-hidden group-focus-visible/signature-pad:border-ring group-focus-visible/signature-pad:ring-(length:--glowyx-ring-width,3px) group-focus-visible/signature-pad:ring-ring",
        "has-[>input:focus-visible]:outline-hidden has-[>input:focus-visible]:border-ring has-[>input:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[>input:focus-visible]:ring-ring",
        "group-data-invalid/signature-pad:border-destructive group-data-invalid/signature-pad:ring-(length:--glowyx-ring-width,3px) group-data-invalid/signature-pad:ring-destructive/25",
        "group-data-invalid/signature-pad:has-[>input:focus-visible]:ring-destructive group-focus-visible/signature-pad:group-data-invalid/signature-pad:ring-destructive",
        // Forced colours paint over the red and draw no ring.
        "forced-colors:group-data-invalid/signature-pad:border-2 forced-colors:group-data-invalid/signature-pad:border-dashed",
        "data-readonly:[--field-bg:var(--muted)]",
        field.disabled &&
          "cursor-(--glowyx-cursor-disabled,not-allowed) opacity-50 [--field-edge:transparent] forced-colors:border-[GrayText] forced-colors:text-[GrayText] forced-colors:opacity-100",
        className,
      )}
      style={{ height, "--signature-pen": penColor, ...style } as CSSProperties}
      {...props}
    >
      {line && (
        <span
          aria-hidden="true"
          data-slot="signature-pad-line"
          className="pointer-events-none absolute inset-x-4 bottom-[28%] flex border-muted-foreground/70 border-b border-dashed pb-1 text-muted-foreground group-data-invalid/signature-pad:border-destructive"
        >
          <XIcon data-slot="signature-pad-cross" className="size-3.5" />
        </span>
      )}
      {picture && (
        // By its shape, so that dark ink can be read in dark mode too. An address and never markup:
        // the picture may come from another person.
        <span
          role="img"
          aria-label={labels.signed(picture.name)}
          data-slot="signature-pad-picture"
          className="mask-contain mask-no-repeat mask-bottom-left rtl:mask-bottom-right absolute start-9 end-4 bottom-[18%] bg-(--signature-pen,currentColor) text-foreground [print-color-adjust:exact] forced-color-adjust-none forced-colors:bg-[CanvasText]"
          style={{
            // As large as it was made, or as there is room for.
            maxWidth: natural.width,
            height: `min(${natural.height}px, 82% - 1rem)`,
            maskImage: mask,
            WebkitMaskImage: mask,
          }}
        />
      )}
      {children}
    </div>
  );
}

/** What to do here, on the line. In plain letters, or it would look like a signature. */
const Hint = ({ children }: { children: string }) => (
  <span
    aria-hidden="true"
    data-slot="signature-pad-hint"
    className="pointer-events-none absolute start-9 end-4 bottom-[28%] select-none truncate pb-1 text-muted-foreground text-sm leading-none"
  >
    {children}
  </span>
);

export type SignaturePadCanvasProps = ComponentPropsWithoutRef<"div">;

/** What the pen is doing now. Not in state: a line has to follow the hand without a render between. */
interface Hand {
  id: number;
  type: string;
  lines: ReturnType<typeof startLine>[];
  /** Whether it is over the pad. */
  inside: boolean;
}

/**
 * The area to draw in, there while one draws. Its children stand over it: by default the
 * `SignaturePadActions`, and with `null` nothing.
 */
export const SignaturePadCanvas = forwardRef<HTMLDivElement, SignaturePadCanvasProps>(
  function SignaturePadCanvas(props, ref) {
    const pad = usePad("SignaturePadCanvas");
    return pad.mode === "draw" ? <DrawingArea {...props} pad={pad} forwardedRef={ref} /> : null;
  },
);

function DrawingArea({
  pad,
  forwardedRef,
  ...props
}: SignaturePadCanvasProps & { pad: Pad; forwardedRef: Ref<HTMLDivElement> }) {
  const { drafts, picture, labels, penWidth, readOnly, field, draw } = pad;
  const { strokes } = drafts;
  const paper = useRef<SVGSVGElement>(null);
  const live = useRef<SVGPathElement>(null);
  const hand = useRef<Hand | null>(null);
  const penSeen = useRef(Number.NEGATIVE_INFINITY);
  const [drawing, setDrawing] = useState(false);
  const [box, setBox] = useState<SizeEntry>({ width: 0, height: 0 });
  useAttach(
    paper,
    useCallback((element: SVGSVGElement) => observeSize(element, setBox), []),
  );

  const path = useMemo(() => strokes.map(strokePath).join(""), [strokes]);
  // The ink is measured from the start of the line, and only shrinks where it wouldn't fit.
  const scale = useMemo(() => {
    const ink = inkBox(strokes, true);
    if (!ink || !box.width) return 1;
    const fits = (room: number, need: number) => (need > 0 ? room / need : 1);
    return Math.min(
      1,
      fits(box.width, ink.x + ink.width),
      fits(box.height * LINE, -ink.y),
      fits(box.height * (1 - LINE), ink.y + ink.height),
    );
  }, [strokes, box]);
  const [width, height] = [box.width / scale, box.height / scale];

  // The finished stroke is in the picture now.
  useIsomorphicLayoutEffect(() => {
    if (strokes && !hand.current) live.current?.setAttribute("d", "");
  }, [strokes]);

  const follow = (event: globalThis.PointerEvent, now: Hand) => {
    const area = paper.current?.getBoundingClientRect();
    if (!area?.width) return;
    // The dialog around it may still be growing, or the page be zoomed by a transform.
    const x = (event.clientX - area.left) / area.width;
    const y = (event.clientY - area.top) / area.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) {
      now.inside = false;
      return;
    }
    if (!now.inside || now.lines.length === 0) now.lines.push(startLine(penWidth));
    now.inside = true;
    now.lines.at(-1)?.add({
      x: x * (width || area.width),
      y: (y - LINE) * (height || area.height),
      time: event.timeStamp,
      pressure: event.pointerType === "pen" && event.pressure > 0 ? event.pressure : undefined,
    });
  };

  const finish = () => {
    const now = hand.current;
    if (!now) return;
    hand.current = null;
    setDrawing(false);
    const lines = now.lines.map(({ points }) => points).filter((points) => points.length > 0);
    if (lines.length > 0) draw(lines);
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    const { pointerId: id, pointerType: type, timeStamp, currentTarget } = event;
    if (type === "pen") penSeen.current = timeStamp;
    if (event.button !== 0 || currentTarget.closest("fieldset:disabled")) return;
    if (type === "touch" && timeStamp - penSeen.current < PALM) return;
    // The palm comes down before the pen, and gives way to it.
    if (hand.current && !(type === "pen" && hand.current.type === "touch")) return;
    try {
      currentTarget.setPointerCapture?.(id);
    } catch {
      // Lifted already. Its end comes all the same.
    }
    hand.current = { id, type, lines: [], inside: true };
    follow(event.nativeEvent, hand.current);
    show();
    setDrawing(true);
  };
  const show = () =>
    live.current?.setAttribute(
      "d",
      (hand.current?.lines ?? []).map(({ points }) => linePath(points)).join(""),
    );
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const now = hand.current;
    if (event.pointerType === "pen") penSeen.current = event.timeStamp;
    if (now?.id !== event.pointerId) return;
    // Let go where nobody saw it.
    if (event.pointerType === "mouse" && !(event.buttons & 1)) {
      finish();
      return;
    }
    // A quick hand is in many places between two frames, and the browser tells them all if asked.
    const places = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const place of places.length > 0 ? places : [event.nativeEvent]) follow(place, now);
    show();
  };
  const onEnd = (event: PointerEvent<SVGSVGElement>) => {
    if (hand.current?.id === event.pointerId) finish();
  };

  const locked = readOnly || field.disabled || picture !== undefined;
  // Locked in the middle of a stroke, the pad hears of no end, and would wait for it for ever.
  useEffect(() => {
    if (!locked || !hand.current) return;
    hand.current = null;
    live.current?.setAttribute("d", "");
    setDrawing(false);
  }, [locked]);
  const isEmpty = strokes.length === 0 && !drawing;
  return (
    <Frame area="signature-pad-canvas" forwardedRef={forwardedRef} {...props}>
      {!picture && isEmpty && !readOnly && <Hint>{labels.hint}</Hint>}
      {!picture && (
        <svg
          ref={paper}
          role="img"
          aria-label={isEmpty ? labels.empty : labels.signed(undefined)}
          data-slot="signature-pad-paper"
          // In a Drawer a stroke down would close it.
          data-base-ui-swipe-ignore=""
          viewBox={box.width ? `0 ${-LINE * height} ${width} ${height}` : undefined}
          className={cn(
            "absolute inset-0 size-full select-none [-webkit-touch-callout:none]",
            // Only here: beside the pad, a finger scrolls the page.
            !locked && "cursor-crosshair touch-none",
          )}
          {...(!locked && {
            onPointerDown,
            onPointerMove,
            onPointerUp: onEnd,
            onPointerCancel: onEnd,
            onLostPointerCapture: onEnd,
          })}
        >
          <path d={path} fill="var(--signature-pen)" />
          <path ref={live} fill="var(--signature-pen)" />
        </svg>
      )}
      {props.children === undefined ? <SignaturePadActions /> : props.children}
    </Frame>
  );
}

const typeSizes = { sm: 28, md: 36, lg: 48 };

export type SignaturePadTypeProps = ComponentPropsWithoutRef<"div">;

/** The area to type a name in, there while one types. Its children are as in `SignaturePadCanvas`. */
export const SignaturePadType = forwardRef<HTMLDivElement, SignaturePadTypeProps>(
  function SignaturePadType(props, ref) {
    const pad = usePad("SignaturePadType");
    return pad.mode === "type" ? <WritingArea {...props} pad={pad} forwardedRef={ref} /> : null;
  },
);

function WritingArea({
  pad,
  forwardedRef,
  ...props
}: SignaturePadTypeProps & { pad: Pad; forwardedRef: Ref<HTMLDivElement> }) {
  const { drafts, picture, labels, typedFonts, field, input, write, required, readOnly } = pad;
  const [width, setWidth] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(frame, forwardedRef);
  useAttach(
    frame,
    useCallback(
      (element: HTMLDivElement) => observeSize(element, (entry) => setWidth(entry.width)),
      [],
    ),
  );
  const largest = typeSizes[pad.size];

  // A long name gets smaller, as on paper. Not below 16px, where a phone would zoom in.
  // Everything listed below changes how long it is.
  useIsomorphicLayoutEffect(() => {
    const element = input.current;
    if (!element) return;
    element.style.setProperty("font-size", `${largest}px`);
    const { scrollWidth, clientWidth } = element;
    if (scrollWidth > clientWidth) {
      element.style.setProperty(
        "font-size",
        `${Math.max(16, Math.floor((largest * clientWidth) / scrollWidth))}px`,
      );
    }
  }, [drafts.name, drafts.font, largest, width, picture]);

  return (
    <Frame area="signature-pad-type" {...props} forwardedRef={ref}>
      {!picture && !drafts.name && !readOnly && <Hint>{labels.nameHint}</Hint>}
      {!picture && (
        <input
          ref={input}
          type="text"
          data-slot="signature-pad-input"
          aria-label={labels.name}
          aria-describedby={field["aria-describedby"]}
          aria-invalid={field["aria-invalid"]}
          aria-required={required || undefined}
          autoComplete="name"
          spellCheck={false}
          maxLength={LONGEST_NAME}
          disabled={field.disabled}
          readOnly={readOnly}
          value={drafts.name}
          onChange={(event) => write(event.target.value, drafts.font)}
          className="absolute start-9 end-4 bottom-[calc(28%-0.5em)] h-[1.6em] min-w-0 border-0 bg-transparent p-0 text-(--signature-pen) leading-[1.6] focus-visible:outline-hidden disabled:cursor-(--glowyx-cursor-disabled,not-allowed)"
          style={{ fontFamily: typedFonts[drafts.font % typedFonts.length] }}
        />
      )}
      {props.children === undefined ? <SignaturePadActions /> : props.children}
    </Frame>
  );
}

export type SignaturePadUploadProps = ComponentPropsWithoutRef<"div">;

/** The area for a photo of a signature, there while `"upload"` is chosen. Its children are as in `SignaturePadCanvas`. */
export const SignaturePadUpload = forwardRef<HTMLDivElement, SignaturePadUploadProps>(
  function SignaturePadUpload(props, ref) {
    const { mode, picture, labels, field, size, busy, problem, read, readOnly } =
      usePad("SignaturePadUpload");
    const file = useRef<HTMLInputElement>(null);
    const [over, setOver] = useState(false);
    if (mode !== "upload") return null;
    const open = !picture && !readOnly && !field.disabled;
    return (
      <Frame
        area="signature-pad-upload"
        line={picture !== undefined || readOnly}
        {...props}
        forwardedRef={ref}
        {...(open && {
          onDragOver: (event) => {
            event.preventDefault();
            setOver(true);
          },
          onDragLeave: ({ currentTarget, relatedTarget }) => {
            if (!currentTarget.contains(relatedTarget as Node | null)) setOver(false);
          },
          onDrop: (event) => {
            event.preventDefault();
            setOver(false);
            read(event.dataTransfer.files[0]);
          },
        })}
      >
        {!picture && !readOnly && (
          <div
            data-slot="signature-pad-drop"
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center",
              over && "bg-primary/8",
            )}
          >
            <Button
              variant="outline"
              size={size}
              disabled={field.disabled}
              loading={busy}
              onClick={() => file.current?.click()}
            >
              <UploadIcon aria-hidden="true" />
              {labels.choose}
            </Button>
            <p
              role="alert"
              data-slot="signature-pad-problem"
              className="wrap-break-word text-destructive text-sm empty:hidden forced-colors:font-semibold"
            >
              {problem}
            </p>
            {!problem && !field.disabled && (
              <p data-slot="signature-pad-photo" className="text-muted-foreground text-sm">
                {labels.photo}
              </p>
            )}
            <input
              ref={file}
              type="file"
              accept="image/*"
              hidden
              data-slot="signature-pad-file"
              onChange={(event) => {
                read(event.target.files?.[0]);
                // So that the same file can be chosen again.
                event.target.value = "";
              }}
            />
          </div>
        )}
        {props.children === undefined ? picture && <SignaturePadActions /> : props.children}
      </Frame>
    );
  },
);

export type SignaturePadActionsProps = ComponentPropsWithoutRef<"div">;

/** Undo and Clear, in the corner of the area they stand in, or wherever you put them. */
export const SignaturePadActions = forwardRef<HTMLDivElement, SignaturePadActionsProps>(
  function SignaturePadActions({ className, ...props }, ref) {
    const pad = usePad("SignaturePadActions");
    const { mode, drafts, picture, labels, typedFonts, field, readOnly, undo, clear, write } = pad;
    if (readOnly) return null;
    const button = { size: "sm", disabled: field.disabled } as const;
    /** Out of use, a button keeps the focus that it has just been pressed with. */
    const idle = (nothing: boolean) =>
      field.disabled ? {} : { disabled: nothing, focusableWhenDisabled: true };
    return (
      <div
        ref={ref}
        data-slot="signature-pad-actions"
        className={cn(
          "flex [[data-slot^=signature-pad-]>&]:absolute [[data-slot^=signature-pad-]>&]:end-1.5 [[data-slot^=signature-pad-]>&]:top-1.5",
          className,
        )}
        {...props}
      >
        {mode === "draw" && (
          <IconButton
            label={labels.undo}
            {...button}
            {...idle(drafts.strokes.length === 0)}
            onClick={undo}
          >
            <UndoIcon aria-hidden="true" className="glowyx rtl:-scale-x-100" />
          </IconButton>
        )}
        {mode === "type" && typedFonts.length > 1 && !picture && (
          <IconButton
            label={labels.font}
            {...button}
            onClick={() => write(drafts.name, (drafts.font + 1) % typedFonts.length)}
          >
            <PenLineIcon aria-hidden="true" />
          </IconButton>
        )}
        <IconButton
          label={labels.clear}
          {...button}
          {...idle(!picture && drafts.strokes.length === 0 && !drafts.name)}
          onClick={clear}
        >
          <EraserIcon aria-hidden="true" />
        </IconButton>
      </div>
    );
  },
);
