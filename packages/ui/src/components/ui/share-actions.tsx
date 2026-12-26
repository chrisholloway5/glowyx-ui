"use client";

import { cn } from "cn";
import { CheckIcon, LinkIcon, MailIcon, PrinterIcon, Share2Icon, XIcon } from "lucide-react";
import {
  createContext,
  type ElementType,
  forwardRef,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  useContext,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type CopyStatus, useCopy } from "../../hooks/use-copy.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { usePrint } from "../../hooks/use-print.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { Button } from "./button.js";
import { CopyButton } from "./copy-button.js";
import { IconButton } from "./icon-button.js";
import { Menu, MenuContent, MenuItem, MenuLinkItem, MenuTrigger } from "./menu.js";

export interface ShareContent {
  /**
   * The address to pass on. What campaigns add to it, such as `utm_source`, is left out. Default: the page's
   * canonical address, or else the one it has, without its query.
   */
  url?: string | undefined;
  /** What it is called. Default: the page's title. */
  title?: string | undefined;
  /** A sentence that goes with it, into the email and the device's sheet. */
  text?: string | undefined;
}

type Content = Record<keyof ShareContent, string>;

/** These tell a network which reader pressed what. They are no part of the page's address. */
const marks = /^(?:utm_[^=]*|fbclid|gclid|msclkid|mc_eid)(?:=|$)/i;

/** An empty text for an address without a host, as long as there is no page to complete it. */
function cleanAddress(url = "", base?: string): string {
  try {
    const address = new URL(url, base);
    const query = address.search.slice(1).split("&");
    address.search = query.filter((part) => !marks.test(part)).join("&");
    return address.href;
  } catch {
    return "";
  }
}

/** Half an emoji, as a title that was cut may have it, can't stand in an address. */
const whole = (text = "") => text.replace(/[\ud800-\udfff]/gu, "").trim();

/** What is passed on, with what the page says of itself where nothing was given. */
function contentOf({ url, title, text }: ShareContent): Content {
  const canonical = document.querySelector<HTMLLinkElement>("link[rel~=canonical][href]");
  const page = canonical?.href || location.href.replace(/[?#].*$/, "");
  return {
    url: cleanAddress(url ?? page, document.baseURI) || page,
    title: whole(title ?? document.title),
    text: whole(text),
  };
}

function mailHref({ url, title, text }: Content): string {
  const subject = title && `subject=${encodeURIComponent(title.replace(/\s+/g, " "))}&`;
  const body = `${text && `${text}\n\n`}${url}`.replace(/\r?\n/g, "\r\n");
  return `mailto:?${subject}body=${encodeURIComponent(body)}`;
}

/** By the device's sheet, by a copy where there is none, or not at all, as somebody closed the sheet. */
export type ShareOutcome = "shared" | "copied" | "closed" | "failed";

/** The button that was pressed. */
type Near = { near?: Element | undefined };

export interface UseShareReturn {
  /** Whether the browser has a share sheet. `false` on a server and until the page is hydrated. */
  canShare: boolean;
  /**
   * Opens that sheet, or copies the address where there is none. Call it in the press itself. It never
   * rejects. What you hand it goes before what the hook has. `near` is the button that was pressed: some
   * browsers need it to copy inside a dialog.
   */
  share: (content?: ShareContent, options?: Near) => Promise<ShareOutcome>;
  /** Copies the address. Resolves to `true` once it is on the clipboard. */
  copy: (content?: ShareContent, options?: Near) => Promise<boolean>;
  /** How the last copy went, for two seconds. */
  status: CopyStatus;
  /** Short for `status === "copied"`. */
  copied: boolean;
}

/** Passes a page on, by the device's own share sheet or by its address on the clipboard. */
export function useShare(content: ShareContent = {}): UseShareReturn {
  const canShare = useHydrated() && typeof navigator.share === "function";
  const { copy: write, status, copied } = useCopy();
  const copy = useStableCallback((own?: ShareContent, options?: Near) =>
    write(contentOf({ ...content, ...own }).url, options),
  );
  const share = useStableCallback(
    async (own?: ShareContent, options?: Near): Promise<ShareOutcome> => {
      if (typeof navigator.share === "function") {
        const { text, ...page } = contentOf({ ...content, ...own });
        try {
          await navigator.share({ ...page, ...(text && { text }) });
          return "shared";
        } catch (error) {
          // Somebody closed the sheet, or pressed again while it opened. Any other reason, such as a frame
          // that may not share, means that it can't be done here.
          const { name } = (error ?? {}) as Error;
          if (name === "AbortError" || name === "InvalidStateError") return "closed";
        }
      }
      return (await copy(own, options)) ? "copied" : "failed";
    },
  );
  return { canShare, share, copy, status, copied };
}

/** A service of your choice. None is built in. */
export interface ShareService {
  id: string;
  /** What a press does, with its verb: "Share on Harbour Social". */
  label: string;
  icon: ReactNode;
  /** Its address for a page. Both come as they are: put them through `encodeURIComponent`. */
  href: (url: string, title: string) => string;
}

export interface ShareActionsLabels {
  /** The name of the group, and of the button that opens the menu. Default "Share this page". */
  group: string;
  /** Opens the device's sheet. Default "Share". */
  share: string;
  /** The same as a row of the menu. Default "More ways to share". */
  more: string;
  /** Default "Copy link". */
  copy: string;
  /** Default "Link copied". */
  copied: string;
  /** Default "Not copied". */
  notCopied: string;
  /** Default "Send by email". */
  email: string;
  /** Default "Print". */
  print: string;
  /** Stands behind the name of a service. Default "opens in a new tab". */
  newTab: string;
}

const english: ShareActionsLabels = {
  group: "Share this page",
  share: "Share",
  more: "More ways to share",
  copy: "Copy link",
  copied: "Link copied",
  notCopied: "Not copied",
  email: "Send by email",
  print: "Print",
  newTab: "opens in a new tab",
};

export type ShareActionName = "device" | "copy" | "email" | "print";

export interface ShareActionsOwnProps extends ShareContent {
  /**
   * What is offered, in this order. Of the device's sheet and the copy, a row shows one: the sheet, which
   * can copy too, under a finger, and else the copy. Default `["device", "copy", "email"]`.
   */
  actions?: readonly (ShareActionName | ShareService)[] | undefined;
  /** Beside each other, below each other, or in a menu that one button opens. Default `"row"`. */
  layout?: "row" | "column" | "menu" | undefined;
  /** Icons with tooltips, or icons with words. The rows of a menu always have words. Default `"icons"`. */
  show?: "icons" | "text" | undefined;
  /** The height, 32 or 40px, and 44px under a finger. Default `"sm"`. */
  size?: "sm" | "md" | undefined;
  /** Your own words. Those you leave out are English. */
  labels?: Partial<ShareActionsLabels> | undefined;
  /** Called with the action's id once the page is passed on, and for a link when it is pressed. */
  onShare?: ((id: string) => void) | undefined;
  /** `ShareAction`s in an arrangement of your own, in place of `actions`. */
  children?: ReactNode | undefined;
}

export type ShareActionsProps = ShareActionsOwnProps &
  Omit<PartProps<"div">, keyof ShareActionsOwnProps>;

interface Shared extends Pick<ShareActionsOwnProps, "onShare"> {
  layout: NonNullable<ShareActionsOwnProps["layout"]>;
  show: NonNullable<ShareActionsOwnProps["show"]>;
  size: NonNullable<ShareActionsOwnProps["size"]>;
  content: ShareContent;
  words: ShareActionsLabels;
  /** What became of the last copy, in words, and the picture for it. */
  said: string | undefined;
  mark: ReactNode;
  printing: boolean;
  /** Does what no link can do. */
  run: (action: ShareActionName, near: Element) => void;
}

const ShareContext = createContext<Shared | null>(null);

const quiet = "text-muted-foreground hover:text-foreground";
const underFinger = { icons: "pointer-coarse:size-11", text: "pointer-coarse:h-11" };

export interface ShareActionOwnProps {
  /** `"device"` opens the browser's own share sheet, or copies the address where there is none. */
  action: ShareActionName | ShareService;
}

export type ShareActionProps = ShareActionOwnProps & Omit<HTMLAttributes<HTMLElement>, "children">;

/** One way to pass the page on: a button, a link, or a row of the menu. */
export const ShareAction = forwardRef<HTMLElement, ShareActionProps>(function ShareAction(
  { action, className, onClick, ...props },
  ref,
) {
  const shared = useContext(ShareContext);
  if (!shared) throw new Error("ShareAction belongs inside <ShareActions>.");
  const { content, layout, show, size, words, said, mark, printing, onShare, run } = shared;
  const isHydrated = useHydrated();
  const isRow = layout === "menu";
  // A column stands before the text more often than behind it, and so the tooltip covers none. Without
  // room there it goes to the other side.
  const tooltipSide = layout === "column" ? "inline-start" : "top";
  const service = typeof action === "object" ? action : undefined;
  const id = service?.id ?? (action as ShareActionName);
  const classes = cn(
    quiet,
    underFinger[show],
    // Icons below each other, also in a row that wraps: the copy's word may be the shorter of its three.
    show === "text" && "justify-start [&_[data-slot=copy-button-label]]:justify-start",
    className,
  );

  if (action === "copy" && !isRow) {
    return (
      <CopyButton
        ref={ref}
        {...props}
        data-action={id}
        value={() => contentOf(content).url}
        label={words.copy}
        copiedLabel={words.copied}
        errorLabel={words.notCopied}
        shape="link"
        showLabel={show === "text"}
        size={size}
        tooltipSide={tooltipSide}
        onClick={onClick}
        onCopied={() => onShare?.(id)}
        className={classes}
      />
    );
  }

  const own = {
    device: {
      label: isRow ? words.more : words.share,
      icon: isRow ? <Share2Icon aria-hidden="true" /> : mark,
    },
    copy: { label: words.copy, icon: <LinkIcon aria-hidden="true" /> },
    email: { label: words.email, icon: <MailIcon aria-hidden="true" /> },
    print: { label: words.print, icon: <PrinterIcon aria-hidden="true" /> },
  };
  const { label, icon } = service ?? own[action as ShareActionName];
  const isLink = service !== undefined || action === "email";
  const hrefOf = (page: Content) => (service ? service.href(page.url, page.title) : mailHref(page));

  // A server knows the address only when it was given with its host.
  const page = isHydrated
    ? contentOf(content)
    : { url: cleanAddress(content.url), title: whole(content.title), text: whole(content.text) };
  const href = isLink && page.url ? hrefOf(page) : undefined;
  const opens = /^https?:/i.test(href ?? "");
  const link = isLink && { href, ...(opens && { target: "_blank", rel: "noopener" }) };
  const press = (event: MouseEvent<HTMLElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (!isLink) {
      run(action as ShareActionName, event.currentTarget);
      return;
    }
    // An app may have gone to another page since this was drawn.
    (event.currentTarget as HTMLAnchorElement).href = hrefOf(contentOf(content));
    onShare?.(id);
  };

  const common = { ref, ...props, "data-slot": "share-action", "data-action": id, onClick: press };
  const text = (
    <>
      {label}
      {opens && (
        <span data-slot="share-action-note" className="sr-only">
          {/* A space that no browser drops at the start of a box, so that the words don't run together. */}
          {`\u00a0(${words.newTab})`}
        </span>
      )}
    </>
  );
  if (isRow) {
    const Row = (isLink ? MenuLinkItem : MenuItem) as ElementType;
    return (
      <Row {...common} {...link} className={className}>
        {icon}
        <span>{text}</span>
      </Row>
    );
  }
  const loading = action === "print" && printing;
  if (show === "icons") {
    return (
      <IconButton
        {...common}
        label={opens ? `${label} (${words.newTab})` : label}
        size={size}
        tooltip={(action === "device" && said) || true}
        tooltipSide={tooltipSide}
        loading={loading}
        render={link ? <a {...link} /> : undefined}
        className={classes}
      >
        {icon}
      </IconButton>
    );
  }
  const Text = (isLink ? "a" : Button) as ElementType;
  return (
    <Text
      {...common}
      {...(isLink ? link : { variant: "ghost", size, loading })}
      className={cn(isLink && buttonVariants({ variant: "ghost", size }), classes)}
    >
      {icon}
      {text}
    </Text>
  );
});

/** Two of which a row shows one. */
const onePlace = { device: "not-pointer-coarse:hidden", copy: "pointer-coarse:hidden" };

const layouts = {
  row: "flex flex-wrap items-center gap-1",
  column: "flex w-fit flex-col gap-1",
  menu: "inline-flex",
};

/** Passes the page on: by a copy of its address, the device's own share sheet, an email or on paper. */
export const ShareActions = forwardRef<HTMLElement, ShareActionsProps>(function ShareActions(
  {
    url,
    title,
    text,
    actions = ["device", "copy", "email"],
    layout = "row",
    show = "icons",
    size = "sm",
    labels,
    onShare,
    children,
    className,
    ...props
  },
  ref,
) {
  const content = { url, title, text };
  const words = { ...english, ...labels };
  const { canShare, share, copy, status } = useShare(content);
  const { announce, region } = useAnnounce({ delay: 100 });
  const body = useRef<HTMLElement | null>(null);
  const { print, printing } = usePrint(body);
  const isHydrated = useHydrated();
  const isMenu = layout === "menu";

  const said =
    status === "copied" ? words.copied : status === "failed" ? words.notCopied : undefined;
  const mark =
    status === "copied" ? (
      <CheckIcon aria-hidden="true" className="text-success forced-colors:text-inherit" />
    ) : said ? (
      <XIcon aria-hidden="true" className="text-destructive forced-colors:text-inherit" />
    ) : (
      <Share2Icon aria-hidden="true" />
    );

  async function run(action: ShareActionName, near: Element) {
    if (action === "print") {
      body.current = document.body;
      await print();
      onShare?.(action);
      return;
    }
    let outcome: ShareOutcome;
    if (action === "device") outcome = await share(undefined, { near });
    else outcome = (await copy(undefined, { near })) ? "copied" : "failed";
    if (outcome === "copied") announce(words.copied);
    if (outcome === "failed") announce(words.notCopied);
    if (outcome === "shared") onShare?.("device");
    if (outcome === "copied") onShare?.("copy");
  }

  // The sheet can copy as well, so a row needs one of the two. The style sheet knows the pointer before
  // the script does, and so nothing moves when React wakes the page. Without a sheet it is the copy.
  const hasBoth = actions.includes("device") && actions.includes("copy");
  const isOpen = canShare || !isHydrated;
  const places: Record<string, string> = hasBoth && isOpen && !isMenu ? onePlace : {};
  const list =
    children ??
    actions.map((action) => {
      if (action === "device" && hasBoth && !isOpen) return null;
      if (typeof action === "object") return <ShareAction key={action.id} action={action} />;
      return <ShareAction key={action} action={action} className={places[action]} />;
    });

  const trigger = { size, className: cn(quiet, underFinger[show]) };
  return usePart(
    "div",
    "share-actions",
    // On paper it takes no room. It isn't gone, as a browser takes the focus from what is gone, and it would
    // be lost after printing.
    cn(layouts[layout], "print:size-0 print:overflow-hidden", className),
    {
      role: isMenu ? undefined : "group",
      "aria-label": isMenu ? undefined : words.group,
      ...props,
      children: (
        <ShareContext.Provider
          value={{ content, layout, show, size, words, said, mark, printing, onShare, run }}
        >
          {isMenu ? (
            <Menu>
              <MenuTrigger
                data-slot="share-actions-trigger"
                render={
                  show === "icons" ? (
                    <IconButton {...trigger} label={words.group} tooltip={said ?? true}>
                      {mark}
                    </IconButton>
                  ) : (
                    <Button {...trigger} variant="ghost">
                      {mark}
                      {words.share}
                    </Button>
                  )
                }
              />
              <MenuContent align="end" className="print:hidden">
                {list}
              </MenuContent>
            </Menu>
          ) : (
            list
          )}
          {region}
        </ShareContext.Provider>
      ),
    },
    ref,
    { "data-layout": layout, "data-show": show, "data-size": size },
  );
});
