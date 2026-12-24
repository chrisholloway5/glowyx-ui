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
import { Check, Copy, Download } from "lucide-react";
import { type Ref, type RefObject, useEffect, useRef, useState } from "react";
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
import { loadIcon } from "./load";
import { StyleSwitch } from "./look-settings";
import { PixelView, VectorView } from "./views";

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
  onStyle: (style: IconStyle) => void;
  /** Looks for icons of another word. */
  onWords: (words: string) => void;
  onClose: () => void;
  /** What gets the focus when it closes: the icon's own button. */
  focusAfter: (id: string) => HTMLElement | null;
}

/** An icon in every style. The last one stays until the next is there. */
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
  return {
    arts: now?.arts,
    failed: now !== undefined && !now.arts,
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
            {code}
          </code>
        )}
      </span>
      <Button
        ref={buttonRef}
        variant="ghost"
        size="sm"
        aria-label={`Copy ${name}`}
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

/** One icon: large on its grid, as 16 pixels, in every style and size, and every way to take it along. */
export function IconSheet(props: IconSheetProps) {
  const { open, id, title, word, onClose, focusAfter } = props;
  const phone = useMediaQuery("(max-width: 639px)");
  const onOpenChange = (next: boolean) => {
    if (!next) onClose();
  };
  const finalFocus = () => focusAfter(id) ?? true;
  // Enter opens an icon, and Enter once more copies it.
  const copyRef = useRef<HTMLButtonElement>(null);
  const about = `${word} icon`;
  if (phone) {
    return (
      <Drawer side="bottom" open={open} onOpenChange={onOpenChange}>
        <DrawerContent initialFocus={copyRef} finalFocus={finalFocus}>
          <div className="flex flex-col gap-0.5 pe-10">
            <DrawerTitle className="text-xl">{title}</DrawerTitle>
            <DrawerDescription className="first-letter:uppercase">{about}</DrawerDescription>
          </div>
          <Body {...props} copyRef={copyRef} />
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent initialFocus={copyRef} finalFocus={finalFocus} className="max-w-3xl">
        <div className="flex flex-col gap-0.5 pe-10">
          <DialogTitle className="text-xl">{title}</DialogTitle>
          <DialogDescription className="first-letter:uppercase">{about}</DialogDescription>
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
  const [last, setLast] = useState("");
  const art = arts?.[style];

  if (failed) return <LoadFailed what="icon" retry={retry} />;

  const take = (name: string) => ({
    name,
    copied: status === "copied" && last === name,
    onCopy: (code: string, near: Element) => {
      setLast(name);
      copy(code, { near });
    },
  });
  const said = {
    idle: "",
    copying: "",
    copied: `Copied: ${last}`,
    failed: "Couldn't copy. This browser doesn't let the page write to the clipboard.",
  }[status];

  return (
    <div className="grid gap-x-8 gap-y-5 sm:grid-cols-[15rem_minmax(0,1fr)]">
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
