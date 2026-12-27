"use client";

import { cn } from "cn";
import {
  HashIcon,
  ImageOffIcon,
  MousePointer2Icon,
  MoveUpRightIcon,
  PencilIcon,
  RectangleHorizontalIcon,
  Redo2Icon,
  SquareIcon,
  Trash2Icon,
  TypeIcon,
  Undo2Icon,
} from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  type RefObject,
  useContext,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useImageStatus } from "../../hooks/use-image-status.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useObjectUrl } from "../../hooks/use-object-url.js";
import { usePanZoom } from "../../hooks/use-pan-zoom.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type PointerDragEnd,
  type PointerDragPoint,
  usePointerDrag,
} from "../../hooks/use-pointer-drag.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useUndo } from "../../hooks/use-undo.js";
import type { Box } from "../../lib/box-geometry.js";
import { ImageExportError, loadBitmap } from "../../lib/image-export.js";
import { type ImageMark, ImageMarks, markColors, paintMarks } from "../../lib/image-marks.js";
import {
  type ArrowDirection,
  arrowDirection,
  drawMark,
  MARK_LEADING,
  type MarkHandle,
  markAt,
  markBox,
  markHandles,
  markTextSize,
  moveMark,
  type Place,
  resizeMark,
} from "../../lib/image-markup-edit.js";
import { letterOf } from "../../lib/key-letter.js";
import { IconButton, IconToggle } from "./icon-button.js";
import { Spinner } from "./spinner.js";
import { ToggleGroup } from "./toggle-group.js";

export type ImageMarkupTool = "select" | ImageMark["type"];

/** What a mark is called by. */
export interface ImageMarkupMark {
  type: ImageMark["type"];
  /** Which one of its type it is, from 1. For a number, what stands in it. */
  count: number | string;
  /** Where an arrow points. */
  direction?: ArrowDirection | undefined;
  /** What a text says. */
  text?: string | undefined;
}

/** Every word the markup writes or says. */
export interface ImageMarkupLabels {
  /** The names of the two groups of buttons. Default "Tools" and "Colour". */
  tools: string;
  colors: string;
  /** The names of the tools: "Select", "Arrow", "Box", "Pen", "Text", "Number", "Black bar". */
  tool: Readonly<Record<ImageMarkupTool, string>>;
  undo: string;
  redo: string;
  /** The button that takes away the chosen mark. Default "Delete". */
  remove: string;
  /** The name of the list of marks. Default "Marks". */
  marks: string;
  /** What a mark is called: "Arrow 2, points to the lower right". */
  mark: (mark: ImageMarkupMark) => string;
  /** The name of the field that a text is typed in. Default "Text on the picture". */
  textField: string;
  /** Said of the picture, to whoever uses it by keys. */
  hint: string;
  /** Said when Enter can't make a mark, as a pen needs a hand. */
  penHint: string;
  /** Said after each of them. */
  removed: (name: string) => string;
  undone: string;
  redone: string;
  loading: string;
  /** Shown in place of a picture that can't be shown. */
  error: string;
}

const directions: Readonly<Record<ArrowDirection, string>> = {
  up: "up",
  "upper-right": "to the upper right",
  right: "right",
  "lower-right": "to the lower right",
  down: "down",
  "lower-left": "to the lower left",
  left: "left",
  "upper-left": "to the upper left",
};

const english: ImageMarkupLabels = {
  tools: "Tools",
  colors: "Colour",
  tool: {
    select: "Select",
    arrow: "Arrow",
    box: "Box",
    pen: "Pen",
    text: "Text",
    number: "Number",
    redact: "Black bar",
  },
  undo: "Undo",
  redo: "Redo",
  remove: "Delete",
  marks: "Marks",
  mark: ({ type, count, direction, text }) => {
    if (type === "text") return `Text: ${text}`;
    if (type === "arrow") return `Arrow ${count}, points ${directions[direction ?? "right"]}`;
    if (type === "redact") return `Black bar ${count}`;
    return `${{ box: "Box", pen: "Drawing", number: "Number" }[type]} ${count}`;
  },
  textField: "Text on the picture",
  hint: "Enter puts a mark in the middle. Tab goes to the marks: arrow keys move one, Shift and arrow keys change its size, Delete removes it.",
  penHint: "The pen needs a hand to draw. An arrow or a box can be placed by Enter.",
  removed: (name) => `Removed: ${name}`,
  undone: "Undone",
  redone: "Redone",
  loading: "Loading the picture",
  error: "This picture can’t be shown.",
};

/** A colour to mark with. */
export interface ImageMarkupColor {
  /** The name of a colour token, such as `"chart-1"`. */
  color: string;
  /** What people call it. */
  label: string;
}

const ourColors: readonly ImageMarkupColor[] = [
  { color: "chart-2", label: "Orange" },
  { color: "chart-1", label: "Blue" },
  { color: "chart-3", label: "Yellow" },
  { color: "chart-4", label: "Teal" },
];
const ourTools: readonly ImageMarkupTool[] = [
  "select",
  "arrow",
  "box",
  "pen",
  "text",
  "number",
  "redact",
];

export interface ImageMarkupFileOptions {
  /** Default `"image/png"`, which keeps the letters of a screenshot sharp. */
  type?: string | undefined;
  /** From 0 to 1, for WebP and JPEG. Default `0.9`. */
  quality?: number | undefined;
  /** Default the file's own name with the ending of its new type, or `image`. */
  fileName?: string | undefined;
}

export interface ImageMarkupActions {
  /**
   * The picture with its marks painted into the pixels: what is under a black bar is gone from it.
   * Rejects with an ImageExportError, whose `reason` says why.
   */
  getFile: (options?: ImageMarkupFileOptions) => Promise<File>;
  undo: () => void;
  redo: () => void;
}

export interface UseImageMarkupReturn extends ImageMarkupActions {
  status: "loading" | "loaded" | "error";
  marks: readonly ImageMark[];
  canUndo: boolean;
  canRedo: boolean;
  tool: ImageMarkupTool;
  setTool: (tool: ImageMarkupTool) => void;
  /** The token that new marks are drawn in. */
  color: string;
  /** Also gives the chosen mark that colour. */
  setColor: (color: string) => void;
  /** The id of the chosen mark. */
  selected: string | null;
  select: (id: string | null) => void;
  /** Takes a mark away, by default the chosen one. */
  remove: (id?: string) => void;
}

export interface ImageMarkupOwnProps {
  /** The picture: a file that somebody chose, or an address. While it is empty, the picture is on its way. */
  src: string | Blob;
  /** What the picture shows, such as "Screenshot of the checkout". It names the drawing. */
  label: string;
  /**
   * The picture's own size in pixels, in which the marks count. With both, its room is kept and stored
   * marks are there before it has loaded. Default what the picture itself says.
   */
  width?: number | undefined;
  height?: number | undefined;
  /** The marks, the first at the bottom. */
  marks?: readonly ImageMark[] | undefined;
  /** Default none. */
  defaultMarks?: readonly ImageMark[] | undefined;
  /** Called after each step, and not while something is dragged. */
  onMarksChange?: ((marks: readonly ImageMark[]) => void) | undefined;
  tool?: ImageMarkupTool | undefined;
  /** Default the first of `tools` that draws. */
  defaultTool?: ImageMarkupTool | undefined;
  onToolChange?: ((tool: ImageMarkupTool) => void) | undefined;
  /** Which tools there are, in this order. Default all seven. */
  tools?: readonly ImageMarkupTool[] | undefined;
  /** What one can mark with, the first at the start. Default Orange, Blue, Yellow and Teal. */
  colors?: readonly ImageMarkupColor[] | undefined;
  /** Shows the marks, and nothing to change them. Default `false`. */
  readOnly?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<ImageMarkupLabels> | undefined;
  /** The functions of `useImageMarkup`, for a button outside of it. */
  actionsRef?: Ref<ImageMarkupActions> | undefined;
}

export type ImageMarkupProps = ImageMarkupOwnProps &
  Omit<PartProps<"div">, keyof ImageMarkupOwnProps>;

interface Size {
  width: number;
  height: number;
}

interface Markup extends UseImageMarkupReturn {
  label: string;
  labels: ImageMarkupLabels;
  tools: readonly ImageMarkupTool[];
  colors: readonly ImageMarkupColor[];
  readOnly: boolean;
  url: string | undefined;
  size: Size | null;
  image: ReturnType<typeof useImageStatus>;
  imageRef: RefObject<HTMLImageElement>;
  crossOrigin: "anonymous" | undefined;
  /** Makes a step of it. */
  change: (marks: readonly ImageMark[], group?: string) => void;
  nameOf: (mark: ImageMark) => string;
  announce: (message: string) => void;
  /** The text that is being typed, which isn't among the marks yet. */
  editing: ImageMark | null;
  edit: (mark: ImageMark | null) => void;
  /** Ends the typing and gives back the marks with what was typed. `isKeeping`: the focus stays in here. */
  finish: (isKeeping?: boolean) => readonly ImageMark[];
  /** What to give the focus once it is drawn: a mark by its id, or the drawing. */
  focus: { current: string | null };
  drawing: RefObject<HTMLElement>;
}

const MarkupContext = createContext<Markup | null>(null);

function useMarkup(): Markup {
  const markup = useContext(MarkupContext);
  if (!markup) {
    throw new Error("Glowyx UI: useImageMarkup and the parts of ImageMarkup belong inside one.");
  }
  return markup;
}

/** About the most an iPhone draws, in pixels. */
const MOST_PIXELS = 16_000_000;
const DRAWING = "";

let made = 0;
/** Also unlike those that are stored already. */
const newId = () => `${Date.now().toString(36)}-${(made++).toString(36)}`;

/** Whether the picture comes from another site, which may not let it be read. */
function isElsewhere(url: string): boolean {
  try {
    const { protocol, origin } = new URL(url, document.baseURI);
    return protocol.startsWith("http") && origin !== location.origin;
  } catch {
    return false;
  }
}

/** `screen.bmp` and `image/png` give `screen.png`. */
function nameFor(src: string | Blob, type: string): string {
  const name = typeof src === "object" && "name" in src ? String(src.name) : "";
  const ending = type === "image/jpeg" ? "jpg" : (type.split("/")[1] ?? "").replace(/\+.*/, "");
  return `${name.replace(/\.[^.]*$/, "") || "image"}.${ending}`;
}

/** What each mark is called by: they count on within their type. */
function describeMark(mark: ImageMark, marks: readonly ImageMark[]): ImageMarkupMark {
  const place = marks.filter(({ type }) => type === mark.type).indexOf(mark) + 1;
  return {
    type: mark.type,
    count: (mark.type === "number" && mark.text) || place,
    direction: mark.type === "arrow" ? arrowDirection(mark) : undefined,
    text: mark.text?.replace(/\s+/g, " ").trim(),
  };
}

/**
 * Lets people draw on a picture: arrows, boxes, a pen, text, numbers and black bars. Without children
 * it has the tools above the drawing; with `readOnly` only the picture and its marks.
 *
 * The picture itself is never changed. `getFile` of `useImageMarkup` gives a new one with the marks in
 * its pixels: send that, since a black bar that is stored beside the picture hides nothing.
 */
export const ImageMarkup = forwardRef<HTMLElement, ImageMarkupProps>(function ImageMarkup(
  {
    src,
    label,
    width: givenWidth,
    height: givenHeight,
    marks: marksProp,
    defaultMarks = noMarks,
    onMarksChange,
    tools = ourTools,
    tool: toolProp,
    defaultTool = tools.find((tool) => tool !== "select") ?? "select",
    onToolChange,
    colors = ourColors,
    readOnly = false,
    labels: ownLabels,
    actionsRef,
    children,
    ...props
  },
  ref,
) {
  const labels = { ...english, ...ownLabels };

  // The picture. First asked for with leave to read it; without that it can still be shown.
  const url = useObjectUrl(src);
  const image = useImageStatus(url);
  const element = useRef<HTMLImageElement>(null);
  const [refusedFor, setRefusedFor] = useState<string>();
  const isRefused = url !== undefined && refusedFor === url;
  const [known, setKnown] = useState<({ url: string | undefined } & Size) | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (image.status === "error" && url && !isRefused && isElsewhere(url)) setRefusedFor(url);
    if (image.status !== "loaded" || !element.current) return;
    const { naturalWidth: width, naturalHeight: height } = element.current;
    setKnown({ url, width, height });
  }, [image.status, url, isRefused]);
  const natural = known && known.url === url && known.width > 0 && known.height > 0 ? known : null;
  const width = givenWidth ?? natural?.width;
  const height = givenHeight ?? natural?.height;
  const size: Size | null = width && height ? { width, height } : null;
  const status =
    image.status === "error" ? "error" : image.status === "loaded" && size ? "loaded" : "loading";

  // The marks and their steps. Copies, since the steps are frozen and the owner's list isn't ours.
  const history = useUndo<readonly ImageMark[]>(() => [...(marksProp ?? defaultMarks)]);
  const told = useRef(history.value);
  const given = useRef(marksProp);
  const tell = useStableCallback(onMarksChange);
  const { value, reset } = history;
  // Before the paint: an owner who answers at once never shows the marks from before.
  useIsomorphicLayoutEffect(() => {
    if (value === told.current) return;
    told.current = value;
    tell(value);
  }, [value, tell]);
  useIsomorphicLayoutEffect(() => {
    if (marksProp === given.current) return;
    given.current = marksProp;
    // Our own answer, or a copy of it, as an owner has who stores them as JSON.
    if (!marksProp || JSON.stringify(marksProp) === JSON.stringify(told.current)) return;
    // Other marks begin anew, with no step back to the last ones.
    const copy = [...marksProp];
    told.current = copy;
    reset(copy);
  }, [marksProp, reset]);
  const marks = marksProp ?? value;

  const [tool, setToolValue] = useControllableState<ImageMarkupTool>({
    value: toolProp,
    defaultValue: defaultTool,
    onValueChange: onToolChange,
    name: "tool",
  });
  const [color, setColorValue] = useState(colors[0]?.color ?? "foreground");
  const [chosen, setChosen] = useState<string | null>(null);
  const selected = !readOnly && marks.some(({ id }) => id === chosen) ? chosen : null;
  const [editing, setEditing] = useState<ImageMark | null>(null);
  /** The same, known at once: a field that goes away also loses the focus, and would end it twice. */
  const typed = useRef<ImageMark | null>(null);
  const edit = (mark: ImageMark | null) => {
    typed.current = mark;
    setEditing(mark);
  };
  const focus = useRef<string | null>(null);
  const drawing = useRef<HTMLElement>(null);
  const { announce, region } = useAnnounce({ delay: 150 });

  const nameOf = (mark: ImageMark) => labels.mark(describeMark(mark, marks));
  const change = (next: readonly ImageMark[], group?: string) => history.set(next, { group });

  const finish = (isKeeping = false) => {
    const text = typed.current;
    if (!text) return marks;
    edit(null);
    const old = marks.find(({ id }) => id === text.id);
    const hasText = !!text.text?.trim();
    if (hasText) setChosen(text.id);
    if (isKeeping) focus.current = hasText ? text.id : DRAWING;
    // An empty text leaves no mark.
    if (hasText ? old?.text === text.text && old?.color === text.color : !old) return marks;
    const others = marks.filter((mark) => mark !== old);
    const next = !hasText
      ? others
      : old
        ? marks.map((mark) => (mark === old ? text : mark))
        : [...marks, text];
    change(next);
    return next;
  };

  const remove = (id = selected) => {
    const mark = marks.find((mark) => mark.id === id);
    if (!mark || readOnly) return;
    announce(labels.removed(nameOf(mark)));
    if (drawing.current?.contains(drawing.current.ownerDocument.activeElement)) {
      focus.current = DRAWING;
    }
    setChosen(null);
    change(marks.filter((other) => other !== mark));
  };

  const step = (way: "undo" | "redo") => {
    if (readOnly || !(way === "undo" ? history.canUndo : history.canRedo)) return;
    // What had the focus may go with the step.
    if (drawing.current?.contains(drawing.current.ownerDocument.activeElement)) {
      drawing.current.focus({ preventScroll: true });
    }
    history[way]();
    announce(way === "undo" ? labels.undone : labels.redone);
  };

  const actions: ImageMarkupActions = {
    async getFile({ type = "image/png", quality = 0.9, fileName } = {}) {
      const done = finish();
      const source = typeof src === "string" ? element.current : src;
      if (!size || !source) throw new ImageExportError("empty");
      if (isRefused) throw new ImageExportError("cross-origin");
      const colors = drawing.current ? markColors(drawing.current, done) : {};
      const bitmap = await loadBitmap(source);
      const canvas = document.createElement("canvas");
      try {
        const smaller = Math.min(1, Math.sqrt(MOST_PIXELS / (bitmap.width * bitmap.height)));
        canvas.width = Math.max(1, Math.floor(bitmap.width * smaller));
        canvas.height = Math.max(1, Math.floor(bitmap.height * smaller));
        const context = canvas.getContext("2d");
        if (!context) throw new ImageExportError("too-large");
        if (type === "image/jpeg") {
          context.fillStyle = "#fff";
          context.fillRect(0, 0, canvas.width, canvas.height);
        }
        context.imageSmoothingQuality = "high";
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        context.scale(canvas.width / size.width, canvas.height / size.height);
        paintMarks(context, done, colors, size);
        const file = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, type, quality),
        );
        if (!file) throw new ImageExportError("too-large");
        return new File([file], fileName ?? nameFor(src, file.type), { type: file.type });
      } catch (cause) {
        if ((cause as Error | undefined)?.name !== "SecurityError") throw cause;
        throw new ImageExportError("cross-origin", { cause });
      } finally {
        bitmap.close();
        // Safari keeps the memory of a canvas that nobody needs any more.
        canvas.width = canvas.height = 0;
      }
    },
    undo: () => step("undo"),
    redo: () => step("redo"),
  };
  useImperativeHandle(actionsRef, () => actions);

  const markup: Markup = {
    ...actions,
    status,
    marks,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    tool,
    setTool(next) {
      finish();
      setToolValue(next);
      if (next !== "select") setChosen(null);
    },
    color,
    setColor(next) {
      setColorValue(next);
      const mark = marks.find(({ id }) => id === selected);
      if (editing) edit({ ...editing, color: next });
      else if (mark && mark.type !== "redact" && mark.color !== next) {
        change(marks.map((other) => (other === mark ? { ...mark, color: next } : other)));
      }
    },
    selected,
    select: setChosen,
    remove,
    label,
    labels,
    tools,
    colors,
    readOnly,
    url,
    size,
    image,
    imageRef: element as RefObject<HTMLImageElement>,
    crossOrigin: isRefused ? undefined : "anonymous",
    change,
    nameOf,
    announce,
    editing: readOnly ? null : editing,
    edit,
    finish,
    focus,
    drawing: drawing as RefObject<HTMLElement>,
  };

  return usePart(
    "div",
    "image-markup",
    "@container/markup relative flex w-full min-w-0 flex-col items-center gap-3",
    {
      ...props,
      children: (
        <MarkupContext.Provider value={markup}>
          {children ?? (
            <>
              {readOnly ? null : <ImageMarkupToolbar />}
              <ImageMarkupCanvas />
            </>
          )}
          {region}
        </MarkupContext.Provider>
      ),
    },
    ref,
    {
      "data-status": status,
      "data-tool": readOnly ? undefined : tool,
      "data-readonly": readOnly ? "" : undefined,
      onKeyDown: (event: KeyboardEvent) => {
        const isTyping = (event.target as Element).matches("textarea, input, [contenteditable]");
        if (isTyping || event.altKey || !(event.ctrlKey || event.metaKey)) return;
        const key = letterOf(event);
        if (key === "z") step(event.shiftKey ? "redo" : "undo");
        else if (key === "y") step("redo");
        else return;
        event.preventDefault();
      },
    },
  );
});

const noMarks: readonly ImageMark[] = [];

/** What the ImageMarkup around it holds and can do: for a button that sends, or tools of your own. */
export function useImageMarkup(): UseImageMarkupReturn {
  const { status, marks, canUndo, canRedo, tool, color, selected, ...markup } = useMarkup();
  const { getFile, undo, redo, setTool, setColor, select, remove } = markup;
  return {
    ...{ status, marks, canUndo, canRedo, tool, color, selected },
    ...{ getFile, undo, redo, setTool, setColor, select, remove },
  };
}

const icons: Readonly<Record<ImageMarkupTool, ReactNode>> = {
  select: <MousePointer2Icon aria-hidden="true" />,
  arrow: <MoveUpRightIcon aria-hidden="true" />,
  box: <SquareIcon aria-hidden="true" />,
  pen: <PencilIcon aria-hidden="true" />,
  text: <TypeIcon aria-hidden="true" />,
  number: <HashIcon aria-hidden="true" />,
  redact: (
    <RectangleHorizontalIcon
      aria-hidden="true"
      data-slot="image-markup-icon"
      className="fill-current"
    />
  ),
};

/** They work in the drawing only, or they would take letters from whoever has the page's focus. */
const letters: Readonly<Record<ImageMarkupTool, string>> = {
  select: "v",
  arrow: "a",
  box: "b",
  pen: "p",
  text: "t",
  number: "n",
  redact: "r",
};

export interface ImageMarkupToolbarOwnProps {
  /** Buttons of your own, at the end. */
  children?: ReactNode | undefined;
}

export type ImageMarkupToolbarProps = ImageMarkupToolbarOwnProps & PartProps<"div">;

/** Where the tools take two rows, it would stand at the end of one. */
const line = "hidden h-5 w-px shrink-0 bg-border @xl/markup:block forced-colors:bg-[CanvasText]";

/** The tools, the colours and the steps back. In a narrow place it takes two rows. */
export const ImageMarkupToolbar = forwardRef<HTMLElement, ImageMarkupToolbarProps>(
  function ImageMarkupToolbar({ children, ...props }, ref) {
    const markup = useMarkup();
    const { labels, tool, tools, color, colors, readOnly, status } = markup;
    const isOff = readOnly || status !== "loaded";
    const chosen = markup.marks.find(({ id }) => id === markup.selected);
    const isBlack = chosen ? chosen.type === "redact" : tool === "redact";
    // That of the chosen mark, or a press on the one for new marks would change nothing.
    const shownColor = chosen && !isBlack ? chosen.color : color;
    return usePart(
      "div",
      "image-markup-toolbar",
      "flex w-fit max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-[calc(var(--radius)*2)] border border-border bg-card p-1.5 text-card-foreground shadow-md",
      {
        ...props,
        children: (
          <>
            <ToggleGroup
              aria-label={labels.tools}
              size="icon-sm"
              disabled={isOff}
              value={[tool]}
              onValueChange={([next]) => {
                // A press on the current one leaves it pressed.
                if (next) markup.setTool(next as ImageMarkupTool);
              }}
              className="justify-center gap-0.5"
            >
              {tools.map((one) => (
                <IconToggle key={one} value={one} label={labels.tool[one]}>
                  {icons[one]}
                </IconToggle>
              ))}
            </ToggleGroup>
            {colors.length > 1 ? (
              <>
                <span aria-hidden="true" data-slot="image-markup-line" className={line} />
                <ToggleGroup
                  aria-label={labels.colors}
                  size="icon-sm"
                  // A black bar is black in every colour.
                  disabled={isOff || isBlack}
                  value={[shownColor]}
                  onValueChange={([next]) => {
                    if (next) markup.setColor(next);
                  }}
                  className="justify-center gap-0.5"
                >
                  {colors.map(({ color, label }) => (
                    <IconToggle key={color} value={color} label={label}>
                      {/* A shape: Toggle takes the background off all that a pressed one holds, in forced colours. */}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        data-slot="image-markup-color"
                        className="size-4 rounded-full outline-1 outline-foreground/20 forced-color-adjust-none"
                      >
                        <circle cx="8" cy="8" r="8" style={{ fill: `var(--${color})` }} />
                      </svg>
                    </IconToggle>
                  ))}
                </ToggleGroup>
              </>
            ) : null}
            <span aria-hidden="true" data-slot="image-markup-line" className={line} />
            <div data-slot="image-markup-steps" className="flex items-center gap-0.5">
              <IconButton
                size="sm"
                label={labels.undo}
                disabled={isOff || !markup.canUndo}
                focusableWhenDisabled
                onClick={markup.undo}
              >
                <Undo2Icon aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                label={labels.redo}
                disabled={isOff || !markup.canRedo}
                focusableWhenDisabled
                onClick={markup.redo}
              >
                <Redo2Icon aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                label={labels.remove}
                disabled={isOff || !chosen}
                focusableWhenDisabled
                onClick={() => markup.remove()}
              >
                <Trash2Icon aria-hidden="true" />
              </IconButton>
              {children}
            </div>
          </>
        ),
      },
      ref,
    );
  },
);

/** A hand is never quite still: a press that moves less than this, in px, is no drag. */
const STILL = 4;
/** How far from a line a press still counts, in px. */
const REACH = 10;

/** What a drag does. */
interface Grip {
  kind: "draw" | "move" | "resize" | "text";
  /** Where the hand began, in the window and on the picture. */
  x: number;
  y: number;
  from: Place;
  way: Place[];
  id: string;
  mark?: ImageMark | undefined;
  box?: Box | undefined;
  handle?: MarkHandle | undefined;
  moved: boolean;
  /** What it would leave now. The state may still be a move behind when the hand lets go. */
  result?: ImageMark | undefined;
}

const percent = (value: number, of: number) => `${Number(((100 * value) / of).toFixed(4))}%`;

export interface ImageMarkupCanvasOwnProps {
  /** What to offer in place of a picture that can't be shown, such as a button to choose another. */
  errorAction?: ReactNode | undefined;
}

export type ImageMarkupCanvasProps = ImageMarkupCanvasOwnProps & Omit<PartProps<"div">, "children">;

/** The picture with its marks. It is as wide as its place, and at most 70% of the window high. */
export const ImageMarkupCanvas = forwardRef<HTMLElement, ImageMarkupCanvasProps>(
  function ImageMarkupCanvas({ errorAction, ...props }, forwardedRef) {
    const markup = useMarkup();
    const { labels, label, marks, tool, color, size, image, status, readOnly, editing } = markup;
    const { selected, select, change, focus, drawing } = markup;
    const isReady = status === "loaded";
    const isDrawing = !readOnly && tool !== "select";
    const hintId = useId();

    const zoom = usePanZoom({ content: size ?? { width: 4, height: 3 }, disabled: !isReady });
    const { onPointerDown: onPan, onKeyDown: onPanKey, ...frameProps } = zoom.frameProps;
    const content = useRef<HTMLDivElement>(null);
    const contentRef = useMergedRefs<HTMLDivElement>(content, zoom.contentRef);
    const ref = useMergedRefs<HTMLElement>(
      forwardedRef,
      drawing,
      zoom.frameRef,
    ) as unknown as ForwardedRef<HTMLElement>;
    const imageRef = useMergedRefs(markup.imageRef, image.ref);

    /** While something is dragged: what becomes of it, and where it was. */
    const [draft, setDraft] = useState<ImageMark | null>(null);
    const shown = draft
      ? marks.some(({ id }) => id === draft.id)
        ? marks.map((mark) => (mark.id === draft.id ? draft : mark))
        : [...marks, draft]
      : marks;

    // How much room a text takes, only the browser knows.
    const [texts, setTexts] = useState<Readonly<Record<string, Box>>>({});
    const hasTexts = !readOnly && shown.some(({ type }) => type === "text");
    useIsomorphicLayoutEffect(() => {
      if (!hasTexts) return;
      const found: Record<string, Box> = {};
      for (const group of content.current?.querySelectorAll<SVGGElement>("[data-mark]") ?? []) {
        // jsdom has none.
        const box = group.querySelector("text") && group.getBBox?.();
        if (!box) continue;
        // Copied by name: the numbers of the browser's own box are not its own properties.
        const { x, y, width, height } = box;
        found[group.dataset.mark ?? ""] = { x, y, width, height };
      }
      setTexts((last) => (JSON.stringify(last) === JSON.stringify(found) ? last : found));
    }, [marks, draft, editing, hasTexts, size]);
    const boxOf = (mark: ImageMark): Box => {
      const box = markBox(mark, size as Size);
      const text = mark.type === "text" ? texts[mark.id] : undefined;
      if (mark.type !== "text" || !size) return box;
      if (text) return { ...text, width: mark.width || text.width };
      return { ...box, height: box.height || markTextSize(size) * MARK_LEADING };
    };

    const choose = (id: string) => {
      // eslint-disable-next-line -- a ref that the parts share, and nothing drawn depends on it
      focus.current = id;
      select(id);
      // It may be the chosen one already, and then nothing is drawn again.
      giveFocus();
    };
    const giveFocus = () => {
      const id = focus.current;
      if (id === null || !drawing.current) return;
      const target =
        id === DRAWING
          ? drawing.current
          : drawing.current.querySelector<HTMLElement>(
              `[data-slot=image-markup-mark][data-id="${CSS.escape(id)}"]`,
            );
      if (!target) return;
      // eslint-disable-next-line -- a ref that the parts share, and nothing drawn depends on it
      focus.current = null;
      target.focus({ preventScroll: true });
    };
    // After every render, as what gets the focus has to be there first.
    useIsomorphicLayoutEffect(giveFocus);

    const startText = (mark: ImageMark) => {
      select(null);
      markup.edit(mark);
    };

    /** Where a place in the window lies on the picture, and how many of its pixels one px is. */
    const onPicture = (x: number, y: number) => {
      const box = (content.current as HTMLElement).getBoundingClientRect();
      const scale = (size as Size).width / (box.width || 1);
      return { x: (x - box.left) * scale, y: (y - box.top) * scale, scale };
    };

    const grip = useRef<Grip | null>(null);
    /** What the next press takes hold of, or `null` for the picture itself. */
    const take = (event: PointerEvent | ReactPointerEvent): Grip | null => {
      if (!size) return null;
      const { x, y, scale } = onPicture(event.clientX, event.clientY);
      const from = { x, y };
      const base = { x: event.clientX, y: event.clientY, from, way: [from], moved: false };
      const handle = (event.target as Element)
        .closest?.("[data-handle]")
        ?.getAttribute("data-handle") as MarkHandle | null;
      const chosen = marks.find(({ id }) => id === selected);
      if (handle && chosen) {
        return { ...base, kind: "resize", id: chosen.id, mark: chosen, box: boxOf(chosen), handle };
      }
      if (tool === "text") {
        // On a text one writes on in it, and lays no second one over it.
        const texts = marks.filter(({ type }) => type === "text");
        return { ...base, kind: "text", id: newId(), mark: markAt(texts, boxOf, from, 0) };
      }
      if (tool !== "select") return { ...base, kind: "draw", id: newId() };
      const mark = markAt(marks, boxOf, from, REACH * scale);
      return mark ? { ...base, kind: "move", id: mark.id, mark, box: boxOf(mark) } : null;
    };

    /** Where the finger is that draws, for a second one that joins it. */
    const last = useRef<Place>({ x: 0, y: 0 });
    const first = useRef<{ id: number; target: Element } | null>(null);
    const [pinching, setPinching] = useState(false);

    const follow = ({ event }: PointerDragPoint) => {
      const from = grip.current;
      if (!from || !size) return;
      last.current = { x: event.clientX, y: event.clientY };
      const at = onPicture(event.clientX, event.clientY);
      const [dx, dy] = [at.x - from.from.x, at.y - from.from.y];
      if (from.kind === "draw") from.way.push({ x: at.x, y: at.y });
      if (Math.hypot(event.clientX - from.x, event.clientY - from.y) >= STILL) from.moved = true;
      const { mark, box, handle } = from;
      if (from.kind === "draw" && tool !== "select") {
        // A number stands where one presses. Of anything else a mere press would leave nothing to see.
        if (from.moved || tool === "number") {
          from.result = drawMark(tool, from.id, color, from.way, size);
        }
      } else if (from.moved && mark && box) {
        from.result = handle
          ? resizeMark(mark, box, handle, dx, dy, size)
          : moveMark(mark, box, dx, dy, size);
      }
      if (from.result) setDraft(from.result);
    };
    const drag = usePointerDrag({
      disabled: !isReady || readOnly || pinching,
      touch: "claim",
      onMove: follow,
      onEnd({ canceled }: PointerDragEnd) {
        const from = grip.current;
        grip.current = null;
        setDraft(null);
        if (!from || canceled || !size) return;
        const { result } = from;
        if (from.kind === "text") {
          startText(from.mark ?? drawMark("text", from.id, color, [from.from], size));
        } else if (!result) return;
        else if (from.mark) change(marks.map((mark) => (mark.id === result.id ? result : mark)));
        else {
          change([...marks, result]);
          choose(result.id);
        }
      },
    });

    const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
      const target = event.target as Element;
      if (!isReady || target.closest("textarea")) return;
      if (editing) {
        // A press beside the text ends the typing, and does nothing else.
        markup.finish(true);
        return;
      }
      const isSecond = event.pointerType === "touch" && !event.isPrimary;
      if (isSecond && first.current && !pinching) {
        // The second finger: no more drawing, and both move and enlarge the picture.
        const { currentTarget } = event;
        const { id, target } = first.current;
        const { x, y } = last.current;
        const begun = { target, currentTarget, pointerId: id, clientX: x, clientY: y };
        setPinching(true);
        setDraft(null);
        grip.current = null;
        onPan({
          ...begun,
          ...{ button: 0, pointerType: "touch", isPrimary: true, defaultPrevented: false },
        } as unknown as ReactPointerEvent<HTMLElement>);
        onPan(event);
        return;
      }
      if (event.button !== 0) return;
      const next = readOnly || isSecond ? null : take(event);
      if (!next) {
        if (event.isPrimary) {
          first.current = null;
          select(null);
          drawing.current?.focus({ preventScroll: true });
        }
        onPan(event);
        return;
      }
      grip.current = next;
      first.current = { id: event.pointerId, target };
      last.current = { x: event.clientX, y: event.clientY };
      if (next.mark) choose(next.mark.id);
      else {
        select(null);
        drawing.current?.focus({ preventScroll: true });
      }
      drag.onPointerDown?.(event);
    };
    const onPointerEnd = (event: ReactPointerEvent) => {
      if (event.pointerId === first.current?.id) first.current = null;
      // The last of two fingers is gone.
      if (pinching && !first.current) setPinching(false);
    };

    const press = (key: string) => {
      const next = markup.tools.find((one) => letters[one] === key.toLowerCase());
      if (next) markup.setTool(next);
      return next !== undefined;
    };
    const onFrameKey = (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;
      const isPlain = !event.altKey && !event.ctrlKey && !event.metaKey;
      if (!readOnly && isReady && size && isPlain) {
        if (press(event.key)) {
          event.preventDefault();
          return;
        }
        if (event.key === "Enter" && isDrawing) {
          event.preventDefault();
          if (tool === "pen") {
            markup.announce(labels.penHint);
            return;
          }
          // In the middle of what is seen, a quarter of the picture large.
          const middle = { x: zoom.view.x * size.width, y: zoom.view.y * size.height };
          const part = Math.min(size.width, size.height) / (8 * zoom.view.zoom);
          const wide = tool === "redact" ? part * 1.5 : part;
          const high = tool === "redact" ? part / 3 : part;
          const way =
            tool === "text" || tool === "number"
              ? [middle]
              : [
                  { x: middle.x - wide, y: middle.y + high },
                  { x: middle.x + wide, y: middle.y - high },
                ];
          const mark = drawMark(tool, newId(), color, way, size);
          if (tool === "text") {
            startText(mark);
            return;
          }
          change([...marks, mark]);
          choose(mark.id);
          return;
        }
      }
      onPanKey(event);
    };
    const onMarkKey = (event: KeyboardEvent, mark: ImageMark) => {
      if (event.altKey || event.ctrlKey || event.metaKey || !size) return;
      const by = Math.max(1, Math.max(size.width, size.height) / 100);
      const ways: Record<string, [number, number]> = {
        ArrowLeft: [-by, 0],
        ArrowRight: [by, 0],
        ArrowUp: [0, -by],
        ArrowDown: [0, by],
      };
      const way = ways[event.key];
      if (way) {
        const box = boxOf(mark);
        const handle = mark.type === "arrow" ? "end" : mark.type === "text" ? "e" : "se";
        const next = event.shiftKey
          ? resizeMark(mark, box, handle, ...way, size)
          : moveMark(mark, box, ...way, size);
        // Keys that follow each other are one step.
        change(
          marks.map((other) => (other === mark ? next : other)),
          `${event.shiftKey ? "resize" : "move"} ${mark.id}`,
        );
      } else if (event.key === "Delete" || event.key === "Backspace") markup.remove(mark.id);
      else if (event.key === "Escape" && selected) {
        // Only the topmost thing: not the dialog around it.
        event.stopPropagation();
        select(null);
        drawing.current?.focus({ preventScroll: true });
      } else if (!press(event.key)) return;
      event.preventDefault();
    };

    const chosen = shown.find(({ id }) => id === selected);
    const shape = size ? size.width / size.height : 4 / 3;
    const seen = shown.filter(({ id }) => id !== editing?.id);

    return usePart(
      "div",
      "image-markup-canvas",
      cn(
        "relative isolate max-h-(--glowyx-image-markup-max-height,70svh) w-full rounded-(--glowyx-image-markup-radius,--theme(--radius-xl)) bg-muted",
        "outline-ring outline-offset-3 focus-visible:outline-(length:--glowyx-ring-width,3px)",
        "forced-colors:border forced-colors:border-[CanvasText]",
      ),
      {
        ...props,
        children: (
          <>
            {/* biome-ignore lint/a11y/noStaticElementInteractions: a hand draws here, and keys do the same */}
            <div
              data-slot="image-markup-layer"
              className="absolute inset-0"
              // eslint-disable-next-line -- it keeps where the hand is, and nothing drawn depends on it
              onPointerDown={onPointerDown}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              // The focus goes where we give it: to a mark that lies under another one, too.
              onMouseDown={(event: MouseEvent) => {
                if (!(event.target as Element).closest("textarea")) event.preventDefault();
              }}
              onDoubleClick={() => {
                const mark = marks.find(({ id }) => id === selected);
                if (tool === "select" && mark?.type === "text") startText(mark);
              }}
              style={isDrawing ? { ...drag.style, cursor: "crosshair" } : undefined}
            >
              <div
                ref={contentRef}
                data-slot="image-markup-content"
                style={
                  {
                    ...zoom.contentProps.style,
                    // The letters of a text count from the picture's width.
                    containerType: "size",
                    "--glowyx-image-markup-zoom": zoom.view.zoom,
                  } as CSSProperties
                }
              >
                <img
                  // Another element for another way of asking: the old one has failed for good.
                  key={markup.crossOrigin}
                  ref={imageRef}
                  onLoad={image.onLoad}
                  onError={image.onError}
                  crossOrigin={markup.crossOrigin}
                  src={markup.url || undefined}
                  alt={readOnly ? label : ""}
                  draggable={false}
                  data-slot="image-markup-image"
                  className={cn(
                    "pointer-events-none absolute inset-0 size-full max-w-none select-none",
                    status !== "loaded" && "invisible",
                  )}
                />
                {size && status !== "error" ? (
                  <ImageMarks
                    marks={seen}
                    width={size.width}
                    height={size.height}
                    label={seen.map((mark) => markup.nameOf(mark)).join(", ")}
                    aria-hidden={readOnly ? undefined : true}
                  />
                ) : null}
                {readOnly || !isReady || !size ? null : (
                  <>
                    <ul aria-label={labels.marks} data-slot="image-markup-marks">
                      {seen.map((mark) => (
                        <li key={mark.id} data-slot="image-markup-item">
                          <button
                            type="button"
                            aria-label={labels.mark(describeMark(mark, seen))}
                            data-slot="image-markup-mark"
                            data-id={mark.id}
                            data-selected={mark.id === selected ? "" : undefined}
                            onFocus={() => {
                              if (mark.id !== selected) select(mark.id);
                            }}
                            onKeyDown={(event) => onMarkKey(event, mark)}
                            onClick={(event) => {
                              // A pointer's press has done its work. This is Enter, or a voice.
                              if (event.detail > 0) return;
                              if (mark.type === "text") startText(mark);
                              else select(mark.id);
                            }}
                            className={cn(
                              "-translate-1/2 absolute touch-none rounded-[2px]",
                              "outline-ring outline-offset-[calc(4px/var(--glowyx-image-markup-zoom))] focus-visible:outline-[length:calc(3px/var(--glowyx-image-markup-zoom))]",
                              "data-selected:not-focus-visible:outline-dashed data-selected:not-focus-visible:outline-[length:calc(1px/var(--glowyx-image-markup-zoom))]",
                              isDrawing ? "pointer-events-none" : "cursor-move",
                            )}
                            style={placeOf(boxOf(mark), size)}
                          />
                        </li>
                      ))}
                    </ul>
                    {chosen && !editing
                      ? markHandles(chosen, boxOf(chosen)).map(({ handle, at }) => (
                          <span
                            key={handle}
                            aria-hidden="true"
                            data-slot="image-markup-handle"
                            data-handle={handle}
                            className="absolute flex size-6 touch-none items-center justify-center [transform:translate(-50%,-50%)_scale(calc(1/var(--glowyx-image-markup-zoom)))]"
                            style={{
                              left: percent(at.x, size.width),
                              top: percent(at.y, size.height),
                              cursor: cursors[handle],
                            }}
                          >
                            <span
                              data-slot="image-markup-knob"
                              className="size-2.5 rounded-[2px] border-2 border-primary bg-background shadow-sm forced-colors:border-[Highlight]"
                            />
                          </span>
                        ))
                      : null}
                    {editing ? <TextEditor mark={editing} size={size} /> : null}
                  </>
                )}
              </div>
            </div>
            {status === "loading" ? (
              <div
                data-slot="image-markup-loading"
                className="pointer-events-none absolute inset-0 flex items-center justify-center text-muted-foreground"
              >
                <Spinner label={labels.loading} className="size-6" />
              </div>
            ) : null}
            {status === "error" ? (
              <div
                data-slot="image-markup-error"
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto rounded-[inherit] bg-muted p-4 text-center text-foreground text-sm"
              >
                <ImageOffIcon
                  aria-hidden="true"
                  data-slot="image-markup-error-icon"
                  className="size-6 shrink-0 text-muted-foreground"
                />
                <p data-slot="image-markup-error-text" className="max-w-xs text-balance">
                  {labels.error}
                </p>
                {errorAction}
              </div>
            ) : null}
            {readOnly ? null : (
              <span id={hintId} hidden>
                {labels.hint}
              </span>
            )}
          </>
        ),
      },
      ref,
      {
        ...frameProps,
        role: "group",
        "aria-label": label,
        "aria-describedby": readOnly ? undefined : hintId,
        "aria-busy": status === "loading" || undefined,
        onKeyDown: onFrameKey,
        style: {
          aspectRatio: Number(shape.toFixed(6)),
          ...frameProps.style,
          ...(isDrawing ? { cursor: "crosshair", touchAction: "none" } : undefined),
        },
      },
    );
  },
);

const cursors: Readonly<Record<MarkHandle, string>> = {
  nw: "nwse-resize",
  se: "nwse-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  e: "ew-resize",
  start: "crosshair",
  end: "crosshair",
};

/** The box to press, at least 24 px large. */
const placeOf = (box: Box, size: Size): CSSProperties => {
  const least = "calc(24px / var(--glowyx-image-markup-zoom))";
  return {
    left: percent(box.x + box.width / 2, size.width),
    top: percent(box.y + box.height / 2, size.height),
    width: `max(${percent(box.width, size.width)}, ${least})`,
    height: `max(${percent(box.height, size.height)}, ${least})`,
  };
};

/** A field where the text will stand, with letters as large as they will be. */
function TextEditor({ mark, size }: { mark: ImageMark; size: Size }) {
  const { labels, edit, finish } = useMarkup();
  const field = useRef<HTMLTextAreaElement>(null);
  const text = mark.text ?? "";
  useIsomorphicLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    element.setSelectionRange(element.value.length, element.value.length);
  }, []);
  // It grows with what is typed: a browser that can't do so by CSS is still about.
  useIsomorphicLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [text]);
  return (
    <textarea
      ref={field}
      aria-label={labels.textField}
      data-slot="image-markup-text"
      rows={1}
      dir="auto"
      value={text}
      onChange={(event) => edit({ ...mark, text: event.currentTarget.value })}
      onBlur={() => finish()}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        // Enter begins a new line, as in every field with several.
        const isDone = event.key === "Enter" && (event.ctrlKey || event.metaKey);
        if (event.key !== "Escape" && !isDone) return;
        event.preventDefault();
        event.stopPropagation();
        finish(true);
      }}
      className="absolute resize-none overflow-hidden rounded-[2px] border-0 bg-transparent p-0 font-semibold outline-ring outline-dashed outline-[length:calc(2px/var(--glowyx-image-markup-zoom))] outline-offset-[calc(4px/var(--glowyx-image-markup-zoom))] [paint-order:stroke]"
      style={{
        left: percent(mark.x, size.width),
        top: percent(mark.y, size.height),
        width: percent(mark.width || size.width - mark.x, size.width),
        color: `var(--${mark.color})`,
        WebkitTextStroke: "0.24em var(--background)",
        fontFamily: "system-ui, sans-serif",
        fontSize: `${Number(((100 * markTextSize(size)) / size.width).toFixed(4))}cqw`,
        lineHeight: MARK_LEADING,
      }}
    />
  );
}
