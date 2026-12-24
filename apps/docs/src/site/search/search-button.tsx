"use client";

import { Button, hotkeyAria, isApple, Kbd, useHotkey } from "glowyx-ui";
import { Search } from "lucide-react";
import {
  type ComponentType,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { SEARCH_EVENT } from "./open";
import type { SearchDialogProps } from "./search-dialog";

const SHORTCUT = "mod+k";
const never = () => () => {};
const notApple = () => false;

/** What is typed while the dialog is on its way. */
type Early = SearchDialogProps["begin"];

/**
 * Keeps what is typed until the field of the dialog has the focus, so that Ctrl+K and a word right
 * after it lose no letter. Escape gives up.
 */
function keepKeys(early: Early, giveUp: () => void): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Escape") giveUp();
    else if (event.key === "Enter") early.enter = early.query.trim() !== "" && !event.repeat;
    else if (event.key === "Backspace") early.query = [...early.query].slice(0, -1).join("");
    else if ([...event.key].length === 1) early.query += event.key;
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  document.addEventListener("keydown", onKeyDown, true);
  return () => document.removeEventListener("keydown", onKeyDown, true);
}

/**
 * The header's way into search, on the page at every width: it also holds Ctrl+K and answers
 * `openSearch`. The dialog, its code and the lists of names are fetched when it is first opened.
 */
export function SearchButton() {
  const apple = useSyncExternalStore(never, isApple, notApple);
  const [Dialog, setDialog] = useState<ComponentType<SearchDialogProps>>();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [begin, setBegin] = useState<Early>({ id: 0, query: "", enter: false });
  const stopKeeping = useRef<() => void>(undefined);
  /** The opening that is under way. */
  const early = useRef<Early>(undefined);
  const openings = useRef(0);

  const settle = useCallback(() => {
    stopKeeping.current?.();
    stopKeeping.current = undefined;
    early.current = undefined;
    setLoading(false);
  }, []);
  useEffect(() => settle, [settle]);

  const show = useCallback(
    async (query: string) => {
      if (early.current) return;
      const mine: Early = { id: ++openings.current, query, enter: false };
      early.current = mine;
      setLoading(true);
      stopKeeping.current = keepKeys(mine, () => {
        settle();
        setOpen(false);
      });
      try {
        const { SearchDialog } = await import("./search-dialog");
        if (early.current !== mine) return;
        setDialog(() => SearchDialog);
        setBegin(mine);
        setOpen(true);
      } catch {
        if (early.current !== mine) return;
        settle();
        // It came after the page, so it is there also without a network now.
        const { toast } = await import("../late-toaster");
        toast.error("Search couldn’t load", {
          id: "search",
          description:
            "Check your connection, or reload the page: it may be older than the site. Every page is also in the menu or the sidebar.",
          action: { label: "Reload", onClick: () => location.reload() },
        });
      }
    },
    [settle],
  );

  useHotkey(SHORTCUT, () => (open ? setOpen(false) : void show("")), { inDialogs: open });
  useEffect(() => {
    const onAsk = (event: Event) => {
      void show((event as CustomEvent<{ query?: string }>).detail?.query ?? "");
    };
    document.addEventListener(SEARCH_EVENT, onAsk);
    return () => document.removeEventListener(SEARCH_EVENT, onAsk);
  }, [show]);

  return (
    <>
      <Button
        variant="outline"
        data-needs-script=""
        aria-haspopup="dialog"
        aria-keyshortcuts={hotkeyAria(SHORTCUT)}
        loading={loading && !open}
        onClick={() => void show("")}
        className="w-10 shrink-0 px-0 max-sm:border-transparent max-sm:bg-transparent max-sm:shadow-none text-muted-foreground hover:text-foreground sm:w-52 lg:w-44 sm:justify-start sm:gap-2 sm:ps-3 sm:pe-1.5"
      >
        <Search aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Search</span>
        <Kbd aria-hidden="true" className="ms-auto max-sm:hidden">
          {apple ? "⌘K" : "Ctrl K"}
        </Kbd>
      </Button>
      {Dialog && <Dialog open={open} onOpenChange={setOpen} begin={begin} onReady={settle} />}
    </>
  );
}
