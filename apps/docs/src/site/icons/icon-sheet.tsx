"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  useCopy,
  useMediaQuery,
} from "glowyx-ui";
import { Check, ChevronLeft, ChevronRight, Copy, Download } from "lucide-react";
import {
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { LoadFailed } from "../load-failed";
import { paintedHex } from "../read-color";
import { SiteLink } from "../site-link";
import {
  type Art,
  componentCode,
  componentName,
  cssColor,
  type IconStyle,
  importLine,
  inside,
  jsxCode,
  type Look,
  svgCode,
} from "./art";
import { iconHere, loadIcon } from "./load";
import { StyleSwitch } from "./look-settings";
import type { IconName } from "./rows";
import { PixelView, VectorView } from "./views";

/** An icon that this one leads to. */
interface Neighbour {
  icon: IconName;
  category: string;
}

export interface IconSheetProps {
  open: boolean;
  id: string;
  title: string;
  /** It points in reading direction. */
  mirror: boolean;
  category: string;
  /** The category as it stands before "icons": "arrow". */
  word: string;
  tags: readonly string[];
  style: IconStyle;
  look: Look;
  onNpm: boolean;
  /** The icons beside it in the list. Without them it is alone. */
  previous: Neighbour | undefined;
  next: Neighbour | undefined;
  /** Shows another icon in its place. */
  onMove: (id: string) => void;
  onStyle: (style: IconStyle) => void;
  /** Looks for icons of another word. */
  onWords: (words: string) => void;
  onClose: () => void;
  /** What gets the focus when it closes: the icon's own button. */
  focusAfter: (id: string) => HTMLElement | null;
}

/** An icon in every style: at once when its category is here, so that going from one to the next never blinks. */
function useArts(id: string, category: string) {
  const [state, setState] = useState<{ id: string; arts?: Readonly<Record<IconStyle, Art>> }>();
  const [turn, setTurn] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `turn` asks again after a failure
  useEffect(() => {
    let current = true;
    loadIcon(id, category).then(
      (arts) => {
        if (current) setState({ id, arts });
      },
      () => {
        if (current) setState({ id });
      },
    );
    return () => {
      current = false;
    };
  }, [id, category, turn]);
  const now = state?.id === id ? state : undefined;
  const arts = iconHere(id, category) ?? now?.arts;
  return {
    arts,
    failed: now !== undefined && !arts,
    retry: () => setTurn((before) => before + 1),
  };
}

/** The colour that a file on its own can have. The theme's are only known to the page. */
const fileColor = (color: string) =>
  color === "" ? "currentColor" : (paintedHex(cssColor(color)) ?? "currentColor");

function save(name: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
  link.download = name;
  link.click();
  // Safari still reads it after the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

/** A name in quotes goes to the next line whole. A phone has no line that would hold one, so there it runs on. */
const whole = (code: string): ReactNode =>
  code.split(/("[^"]+";?)/).map((part, at) =>
    at % 2 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one line keep their places
      <span key={at} className="max-w-full sm:inline-block">
        {part}
      </span>
    ) : (
      part
    ),
  );

/** One way to take the icon: what it is, its code when that is short, and its button. */
function Take({
  name,
  code,
  line,
  copied,
  onCopy,
  buttonRef,
}: {
  name: string;
  /** Empty as long as the drawing isn't there. */
  code: string;
  /** What stands there in place of a long code. */
  line?: string;
  copied: boolean;
  onCopy: (code: string, near: Element) => void;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <li className="flex items-center gap-3 border-border border-b py-1.5 ps-3 pe-1.5 last:border-b-0">
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-xs first-letter:uppercase">{name}</span>
        {line ? (
          <span className="block text-muted-foreground text-xs">{line}</span>
        ) : (
          <code dir="ltr" className="wrap-anywhere block text-start font-mono text-code leading-5">
            {whole(code)}
          </code>
        )}
      </span>
      <Button
        ref={buttonRef}
        variant="ghost"
        size="sm"
        aria-label={`Copy ${name}`}
        disabled={!code}
        onClick={(event) => onCopy(code, event.currentTarget)}
        className="shrink-0 px-2"
      >
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </li>
  );
}

const TRUE_SIZES = [16, 20, 24, 32, 48];
/** The name, and the way to the icons beside it, left of the button that closes. */
const head = "flex items-start justify-between gap-3 pe-10";

function Step({
  to,
  way,
  onMove,
}: {
  to: Neighbour;
  way: "Previous" | "Next";
  onMove: (to: Neighbour) => void;
}) {
  const Arrow = way === "Next" ? ChevronRight : ChevronLeft;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`${way}: ${to.icon[1]}`}
      onClick={() => onMove(to)}
    >
      <Arrow aria-hidden="true" className="rtl:-scale-x-100" />
    </Button>
  );
}

/** One icon: large on its grid, as 16 pixels, in every style and size, and every way to take it along. */
export function IconSheet(props: IconSheetProps) {
  const { open, id, title, word, previous, next, onMove, onClose, focusAfter } = props;
  const phone = useMediaQuery("(max-width: 639px)");
  const onOpenChange = (now: boolean) => {
    if (!now) onClose();
  };
  const [moved, setMoved] = useState(false);
  if (moved && !open) setMoved(false);
  const move = (to: Neighbour) => {
    setMoved(true);
    onMove(to.icon[0]);
  };
  // Their drawings are fetched before somebody asks for them.
  const near = open ? [previous, next].map((one) => one?.category).join() : "";
  useEffect(() => {
    for (const one of near ? [previous, next] : [])
      if (one) loadIcon(one.icon[0], one.category).catch(() => {});
  }, [near, previous, next]);
  /** The arrow keys go on to the next icon, but among the styles, where they go to the next style. */
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const { key, target, currentTarget } = event;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (key !== "ArrowLeft" && key !== "ArrowRight") return;
    if ((target as Element).closest("[role=group]")) return;
    const back = (key === "ArrowLeft") === (getComputedStyle(currentTarget).direction === "ltr");
    const to = back ? previous : next;
    if (to) move(to);
  };
  const finalFocus = () => focusAfter(id) ?? true;
  // Enter opens an icon, and Enter once more copies it.
  const copyRef = useRef<HTMLButtonElement>(null);
  const about = `${word} icon`;
  const steps = (
    <div className="-mt-2 flex shrink-0">
      {previous ? <Step to={previous} way="Previous" onMove={move} /> : null}
      {next ? <Step to={next} way="Next" onMove={move} /> : null}
      <span aria-live="polite" className="sr-only">
        {moved ? title : ""}
      </span>
    </div>
  );
  if (phone) {
    return (
      <Drawer side="bottom" open={open} onOpenChange={onOpenChange}>
        <DrawerContent initialFocus={copyRef} finalFocus={finalFocus} onKeyDown={onKeyDown}>
          <div className={head}>
            <div className="flex min-w-0 flex-col gap-0.5">
              <DrawerTitle className="text-xl">{title}</DrawerTitle>
              <DrawerDescription className="first-letter:uppercase">{about}</DrawerDescription>
            </div>
            {steps}
          </div>
          <Body {...props} copyRef={copyRef} />
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        initialFocus={copyRef}
        finalFocus={finalFocus}
        onKeyDown={onKeyDown}
        className="max-w-4xl"
      >
        <div className={head}>
          <div className="flex min-w-0 flex-col gap-0.5">
            <DialogTitle className="text-xl">{title}</DialogTitle>
            <DialogDescription className="first-letter:uppercase">{about}</DialogDescription>
          </div>
          {steps}
        </div>
        <Body {...props} copyRef={copyRef} />
      </DialogContent>
    </Dialog>
  );
}

function Body({
  id,
  mirror,
  category,
  word,
  tags,
  style,
  look,
  onNpm,
  onStyle,
  onWords,
  copyRef,
}: IconSheetProps & { copyRef: RefObject<HTMLButtonElement | null> }) {
  const { arts, failed, retry } = useArts(id, category);
  const { copy, status } = useCopy({ resetAfter: 2500 });
  const [last, setLast] = useState({ id, name: "" });
  const art = arts?.[style];

  if (failed) return <LoadFailed what="icon" retry={retry} />;

  const take = (name: string) => ({
    name,
    copied: status === "copied" && last.id === id && last.name === name,
    onCopy: (code: string, near: Element) => {
      setLast({ id, name });
      copy(code, { near });
    },
  });
  const said = {
    idle: "",
    copying: "",
    copied: `Copied: ${last.name}`,
    failed: "Couldn't copy. This browser doesn't let the page write to the clipboard.",
  }[status];

  return (
    <div className="grid gap-x-8 gap-y-5 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
      <div className="grid grid-cols-2 gap-3 self-start sm:grid-cols-1">
        <VectorView art={art} look={look} />
        <PixelView art={art} look={look} />
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <StyleSwitch value={style} onValueChange={onStyle} arts={arts} />
        <ul
          aria-label="At its true sizes"
          className="flex items-end justify-between gap-2 px-2 max-sm:hidden"
        >
          {TRUE_SIZES.map((size) => (
            <li key={size} className="flex flex-col items-center gap-2">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                width={size}
                height={size}
                style={{ color: cssColor(look.color) }}
                // biome-ignore lint/security/noDangerouslySetInnerHtml: paths of our own drawings
                dangerouslySetInnerHTML={{ __html: art ? inside(art) : "" }}
              />
              <span dir="ltr" className="text-muted-foreground text-xs tabular-nums">
                {size} px
              </span>
            </li>
          ))}
        </ul>
        <ul className="rounded-lg border border-border">
          <Take {...take("component")} buttonRef={copyRef} code={componentCode(id, style, look)} />
          <Take {...take("import line")} code={importLine(id, style)} />
          <Take
            {...take("JSX")}
            code={art ? jsxCode(art, look) : ""}
            line="The drawing itself, for a project without the package"
          />
          <Take
            {...take("SVG")}
            code={art ? svgCode(art, look, fileColor(look.color)) : ""}
            line="For HTML, Figma and everything else"
          />
        </ul>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button
            variant="outline"
            className="h-auto min-h-10 max-w-full shrink whitespace-normal"
            disabled={!art}
            onClick={() => {
              if (art)
                save(
                  `${id}${style === "outline" ? "" : `-${style}`}.svg`,
                  svgCode(art, look, fileColor(look.color)),
                );
            }}
          >
            <Download aria-hidden="true" />
            Download SVG
          </Button>
          <span role="status" className={status === "failed" ? "text-sm" : "sr-only"}>
            {said}
          </span>
        </div>
        {onNpm ? null : (
          <p className="text-muted-foreground text-sm">
            {componentName(id, style)} comes to npm with the next version. Until then, copy the JSX.
          </p>
        )}
        {mirror ? (
          <p className="text-muted-foreground text-sm">
            In right-to-left text the component turns round by itself. A copy of its JSX or SVG
            doesn’t.
          </p>
        ) : null}
        {tags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="text-muted-foreground">Also found as</span>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onWords(tag)}
                className="rounded-sm underline decoration-border underline-offset-4 hover:decoration-current focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                {tag}
              </button>
            ))}
          </div>
        ) : null}
        <p className="text-sm">
          <SiteLink
            href={`/docs/icons/${category}/`}
            className="rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            All {word} icons
          </SiteLink>
        </p>
      </div>
    </div>
  );
}
