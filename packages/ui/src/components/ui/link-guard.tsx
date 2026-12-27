"use client";

import { cn } from "cn";
import {
  createContext,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { hostInText } from "../../lib/host-in-text.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { safeUrl } from "../../lib/safe-url.js";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  type AlertDialogContentProps,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { CopyButton } from "./copy-button.js";
import { InlineMessage } from "./inline-message.js";
import { Label } from "./label.js";
import { ScrollBox } from "./scroll-box.js";

export interface LinkGuardOwnProps {
  /**
   * The sites that open without a question: a list of hosts, such as `["docs.example.com"]`, or a
   * function that says so for each address. A host counts for itself alone, and not for its
   * neighbours. Your own site always opens.
   */
  trusted?: readonly string[] | ((url: URL) => boolean) | undefined;
  /**
   * Offers "Always open links to this site", and is called with the host when somebody chose it and
   * opened the link. Put it on your `trusted` list. It isn't offered beside a warning.
   */
  onTrust?: ((host: string) => void) | undefined;
  /**
   * Called when the guard opens an address: after the question, or at once for a trusted one that
   * `open` of `useLinkGuard` was given. A link to a trusted site opens by itself, without this.
   */
  onOpen?: ((url: URL) => void) | undefined;
  /** The dialog. Default `<LinkGuardDialog />`: pass one with `labels` for words of your own. */
  dialog?: ReactElement | undefined;
}

export type LinkGuardProps = LinkGuardOwnProps & PartProps<"div">;

/** What is asked about. */
interface Asked {
  /** The address as the browser reads it, or as it was written when it can't be opened. */
  href: string;
  /** Null for one that never opens. */
  url: URL | null;
  lookalike: boolean;
  /** The host that the link's words name, when it is another one. */
  named: string | null;
}

interface GuardState {
  asked: Asked | null;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  /** What is done when somebody opens the address. */
  confirm: (always: boolean) => void;
  canTrust: boolean;
  /** Where the focus was. */
  returnTo: () => HTMLElement | boolean;
}

const GuardContext = createContext<GuardState | null>(null);
const OpenContext = createContext<((href: string) => void) | null>(null);

export interface UseLinkGuardReturn {
  /**
   * Opens an address in a new tab, after the question unless its site is trusted. Call it in the
   * press itself, or the browser takes the new tab for an unwanted one.
   */
  open: (href: string) => void;
}

/** The guard for buttons that aren't links. It works in any component inside a LinkGuard. */
export function useLinkGuard(): UseLinkGuardReturn {
  const open = useContext(OpenContext);
  if (!open) throw new Error("Glowyx UI: useLinkGuard must be used inside a LinkGuard.");
  return useMemo(() => ({ open }), [open]);
}

/** A telephone number asks by itself before it calls. */
const schemes = ["http", "https", "mailto", "tel"];

const parse = (address: string, base?: string): URL | null => {
  try {
    return new URL(address, base);
  } catch {
    return null;
  }
};

/** The host that an entry of `trusted` names. None with a path: it would let in more than it says. */
function hostOf(entry: string): string | undefined {
  const url = parse(entry.includes("//") ? entry : `https://${entry}`);
  return url && url.pathname === "/" && !url.search && !url.hash ? url.host : undefined;
}

/** Ends of file names, of which some are also ends of host names: "README.md", "deploy.sh". */
const fileEnd =
  /\.(?:md|py|rs|sh|pl|cc|[cm]?[jt]sx?|vue|svelte|go|rb|php|java|kts?|swift|cs|[ch]pp|lua|dart|ipynb|gradle|json|ya?ml|toml|ini|cfg|conf|env|lock|log|bat|exe|xml|html?|s?css|less|csv|sql|txt|tex|pdf|docx?|xlsx?|pptx?|zip|tar|gz|mov|mp[34]|png|jpe?g|gif|svg|webp)$/i;
/** What can stand in the words without being seen. */
const unseen = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
/** The end of a sentence that an address stands in. Tried from the first sign of a row, not from each. */
const sentenceEnd = /(?<![.,;:!?…。，、！？])[.,;:!?…。，、！？]+$/u;

/**
 * The host that a link's words name: the whole text is an address, or a full one with "https://" or
 * "www." stands in it.
 */
function namedHost(words: string): string | null {
  const text = words.replace(unseen, "").trim().replace(sentenceEnd, "");
  const [full] = /(?:https?:\/\/|\bwww\.)[^\s<>"'”’»)\]]+/iu.exec(text) ?? [];
  const [, bare] = /^((?:[\p{L}\p{N}-]+\.)+\p{L}{2,})(?::\d+)?(?:[/?#]\S*)?$/u.exec(text) ?? [];
  // Only the name counts: "bank.example/bill.pdf" is an address, and "README.md" is none.
  const address = full?.replace(sentenceEnd, "") ?? (bare && !fileEnd.test(bare) ? text : null);
  if (!address) return null;
  return parse(/^https?:/i.test(address) ? address : `https://${address}`)?.hostname || null;
}

/** Whether one is the other or a part of it: "docs.example.com" is no surprise behind "example.com". */
function isSameSite(one: string, two: string): boolean {
  const [a, b] = [one, two].map((host) => host.replace(/^www\.|\.$/g, "")) as [string, string];
  return a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);
}

/** The link that was pressed, also inside an element with a shadow root of its own. */
function linkOf(event: MouseEvent<HTMLElement>): Element | null {
  for (const node of event.nativeEvent.composedPath()) {
    if (node === event.currentTarget) return null;
    if (/^(?:a|area)$/i.test((node as Element).localName ?? "")) return node as Element;
  }
  return null;
}

/**
 * Put it around what a model or a stranger wrote. A press on a link to a site that isn't trusted shows
 * where it really leads, and opens it only after that. It covers every link inside, whatever drew it.
 */
export const LinkGuard = forwardRef<HTMLElement, LinkGuardProps>(function LinkGuard(
  { trusted, onTrust, onOpen, dialog = <LinkGuardDialog />, onClick, onAuxClick, ...props },
  ref,
) {
  const [asked, setAsked] = useState<Asked | null>(null);
  const [isOpen, setOpen] = useState(false);
  const from = useRef<HTMLElement | null>(null);

  const isTrusted = (url: URL) =>
    typeof trusted === "function"
      ? trusted(url)
      : (trusted?.some((entry) => hostOf(entry) === url.host) ?? false);

  /** What to ask about an address, or null when there is nothing to ask. */
  const question = (raw: string, { baseURI, location }: Document, words: string): Asked | null => {
    // This page: what Markdown makes of "[here]()".
    if (!raw.trim()) return null;
    const url = parse(raw, baseURI);
    const own = location.origin;
    const safe = safeUrl(raw, { schemes });
    if (!safe) {
      // A file that your app has made itself.
      if (url?.protocol === "blob:" && url.origin === own) return null;
      return { href: raw.trim(), url: null, lookalike: false, named: null };
    }
    const target = safe.external ? parse(safe.href) : url;
    if (!target || !/^https?:$/.test(target.protocol) || target.origin === own) return null;
    if (isTrusted(target)) return null;
    const named = namedHost(words);
    return {
      href: target.href,
      url: target,
      lookalike: safe.lookalike,
      named: named && !isSameSite(named, target.hostname) ? named : null,
    };
  };

  const ask = (next: Asked, origin: HTMLElement | null) => {
    from.current = origin;
    setAsked(next);
    setOpen(true);
  };

  const open = useStableCallback((href: string) => {
    const { activeElement } = document;
    const next = question(href, document, "");
    if (next) {
      ask(next, activeElement as HTMLElement | null);
      return;
    }
    const url = parse(href, document.baseURI);
    if (!url) return;
    onOpen?.(url);
    // A new tab for a mail or a call would stay empty.
    if (/^(?:mailto|tel):$/.test(url.protocol)) window.location.href = url.href;
    else window.open(url.href, "_blank", "noopener,noreferrer");
  });

  const handle = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    const link = linkOf(event);
    const href =
      link?.getAttribute("href") ?? link?.getAttributeNS("http://www.w3.org/1999/xlink", "href");
    if (!link || href == null) return;
    const next = question(href, link.ownerDocument, link.textContent ?? "");
    if (!next) return;
    event.preventDefault();
    ask(next, link as HTMLElement);
  };

  const state: GuardState = {
    asked,
    isOpen,
    setOpen,
    confirm: (always) => {
      if (!asked?.url) return;
      if (always) onTrust?.(asked.url.host);
      onOpen?.(asked.url);
      setOpen(false);
    },
    canTrust: onTrust !== undefined && !asked?.named && !asked?.lookalike,
    // An answer that is still written may have been drawn anew meanwhile.
    returnTo: () => (from.current?.isConnected ? from.current : true),
  };

  const wrapper = usePart("div", "link-guard", "", props, ref, {
    onClick: (event: MouseEvent<HTMLDivElement>) => {
      onClick?.(event);
      handle(event);
    },
    onAuxClick: (event: MouseEvent<HTMLDivElement>) => {
      onAuxClick?.(event);
      // The right button opens the browser's own menu.
      if (event.button === 1) handle(event);
    },
  });

  return (
    <OpenContext.Provider value={open}>
      {wrapper}
      <GuardContext.Provider value={state}>{dialog}</GuardContext.Provider>
    </OpenContext.Provider>
  );
});

export interface LinkGuardLabels {
  /** The question, and the dialog's name. Default `"Open this link?"`. */
  title: string;
  /** Says the host in words, as an address is hard to hear. Default `"It leads to example.com."` */
  leadsTo: (host: string) => string;
  /** The name of the address when it is so long that it scrolls. Default `"Address"`. */
  address: string;
  /** When the link's words name another site. Default `"The link says bank.example, but it leads to evil.example."` */
  mismatch: (named: string, host: string) => string;
  /** When the host has letters that pass for others. Default `"Some letters of this name look like others. It may not be the site you think of."` */
  lookalike: string;
  /** Default `"Always open links to example.com"`. */
  trust: (host: string) => string;
  /** Default `"Copy"`. */
  copy: string;
  /** Default `"Copied"`. */
  copied: string;
  /** Default `"Not copied"`. */
  notCopied: string;
  /** Default `"Cancel"`. */
  cancel: string;
  /** Default `"Open"`. */
  open: string;
  /** The dialog's name for an address that never opens. Default `"This link can't be opened"`. */
  blockedTitle: string;
  /** Default `"Its address isn't one of a website, or it hides where it leads."` */
  blocked: string;
  /** Default `"Close"`. */
  close: string;
}

const defaultLabels: LinkGuardLabels = {
  title: "Open this link?",
  leadsTo: (host) => `It leads to ${host}.`,
  address: "Address",
  mismatch: (named, host) => `The link says ${named}, but it leads to ${host}.`,
  lookalike: "Some letters of this name look like others. It may not be the site you think of.",
  trust: (host) => `Always open links to ${host}`,
  copy: "Copy",
  copied: "Copied",
  notCopied: "Not copied",
  cancel: "Cancel",
  open: "Open",
  blockedTitle: "This link can't be opened",
  blocked: "Its address isn't one of a website, or it hides where it leads.",
  close: "Close",
};

export interface LinkGuardDialogOwnProps {
  /** Your own words. Those you leave out stay in English. */
  labels?: Partial<LinkGuardLabels> | undefined;
}

export type LinkGuardDialogProps = LinkGuardDialogOwnProps &
  Omit<AlertDialogContentProps, "children" | "initialFocus" | "finalFocus">;

/** The address with its host set off, since the rest of it can say anything. */
function Address({ href, host }: { href: string; host: string }) {
  // After the "//", as a short host such as "ps" is in "https" too.
  const at = host ? href.indexOf(host, href.indexOf("//")) : -1;
  if (at < 0) return href;
  return (
    <>
      <span>{href.slice(0, at)}</span>
      <strong data-slot="link-guard-host" className="font-medium text-foreground">
        {host}
      </strong>
      <span>{href.slice(at + host.length)}</span>
    </>
  );
}

/** The dialog of a LinkGuard, for its `dialog`. */
export const LinkGuardDialog = forwardRef<HTMLDivElement, LinkGuardDialogProps>(
  function LinkGuardDialog({ labels, className, ...props }, ref) {
    const guard = useContext(GuardContext);
    if (!guard) throw new Error("Glowyx UI: LinkGuardDialog belongs in the dialog of a LinkGuard.");
    const { asked, isOpen, setOpen, returnTo } = guard;
    const cancel = useRef<HTMLButtonElement>(null);
    const words = { ...defaultLabels, ...labels };
    const host = asked?.url?.host ?? "";
    const blocked = asked !== null && !asked.url;

    return (
      <AlertDialog open={isOpen} onOpenChange={setOpen}>
        <AlertDialogContent
          ref={ref}
          data-slot="link-guard-dialog"
          initialFocus={cancel}
          finalFocus={returnTo}
          className={mergeClassName("gap-4", className)}
          {...props}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{blocked ? words.blockedTitle : words.title}</AlertDialogTitle>
            <AlertDialogDescription render={<div />} className="flex flex-col gap-4">
              {/* The warning has the host in it, and says more. */}
              {!asked?.named && (
                <p>{blocked ? words.blocked : hostInText(words.leadsTo(host), [host])}</p>
              )}
              {(asked?.named || asked?.lookalike) && (
                <InlineMessage
                  tone="warning"
                  size="md"
                  data-slot="link-guard-warning"
                  className="font-medium text-foreground first:mt-1"
                >
                  {asked.named
                    ? hostInText(words.mismatch(asked.named, host), [asked.named, host])
                    : words.lookalike}
                </InlineMessage>
              )}
              <ScrollBox
                axis="y"
                label={words.address}
                dir="ltr"
                data-slot="link-guard-address"
                className="max-h-36 rounded-md bg-muted px-3 py-2 text-start font-mono text-[0.8125rem] text-muted-foreground leading-5 [word-break:break-all] forced-colors:border"
              >
                <Address href={asked?.href ?? ""} host={host} />
              </ScrollBox>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Answers key={asked?.href} guard={guard} words={words} host={host} cancel={cancel} />
        </AlertDialogContent>
      </AlertDialog>
    );
  },
);

interface AnswersProps {
  guard: GuardState;
  words: LinkGuardLabels;
  host: string;
  cancel: { current: HTMLButtonElement | null };
}

/** What can be done. In a component of its own, so that the box is empty for each new address. */
function Answers({ guard, words, host, cancel }: AnswersProps) {
  const { asked, canTrust, confirm } = guard;
  const [always, setAlways] = useState(false);
  if (!asked?.url) {
    return (
      <AlertDialogFooter>
        <AlertDialogClose ref={cancel} render={<Button variant="outline" />}>
          {words.close}
        </AlertDialogClose>
      </AlertDialogFooter>
    );
  }
  return (
    <>
      {canTrust && (
        <Label className="wrap-anywhere items-start font-normal leading-5">
          <Checkbox checked={always} onCheckedChange={setAlways} className="mt-0.5" />
          <span data-slot="link-guard-trust" className="min-w-0">
            {hostInText(words.trust(host), [host])}
          </span>
        </Label>
      )}
      <AlertDialogFooter>
        <CopyButton
          value={asked.href}
          showLabel
          label={words.copy}
          copiedLabel={words.copied}
          errorLabel={words.notCopied}
          // Its icon is in line with the text above, whichever of its words is the longest.
          className="sm:-ms-5 sm:me-auto sm:[&_[data-slot=copy-button-label]]:justify-start"
        />
        <AlertDialogClose ref={cancel} render={<Button variant="outline" />}>
          {words.cancel}
        </AlertDialogClose>
        {/* A link and not a button: it leads somewhere, and the browser sees that somebody pressed it. */}
        <a
          data-slot="link-guard-open"
          href={asked.href}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants())}
          onClick={(event) => {
            // In React this press goes on to whatever the guard stands in: another guard would ask again.
            event.stopPropagation();
            confirm(always && canTrust);
          }}
        >
          {words.open}
        </a>
      </AlertDialogFooter>
    </>
  );
}
