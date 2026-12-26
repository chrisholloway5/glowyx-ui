"use client";

import { cn } from "cn";
import {
  GlobeIcon,
  type LucideIcon,
  MonitorIcon,
  SmartphoneIcon,
  SquareTerminalIcon,
  TabletIcon,
} from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactNode,
  useRef,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Link } from "./link.js";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "./popover.js";

/** What a visitor's device runs. A tablet by Apple counts as `ios`. */
export type AppStoreSystem = "ios" | "android" | "macos" | "windows" | "linux";

export interface AppStoreButtonLabels {
  /** The small line when there is no address yet. Default "Coming soon". */
  comingSoon: string;
  /** What a screen reader adds to a link that opens a new tab. Default "opens in a new tab". */
  newTab: string;
  /** Below the code. Default "Point the camera of your phone at the code to open the page." */
  scan: string;
  /** The link beside the code. Default "Open the page here". */
  open: string;
}

export interface AppStoreButtonOwnProps {
  /** The large line, such as "Android". */
  title: string;
  /** The small line above it. Default `"Get it for"`. */
  label?: string | undefined;
  /** Chooses the icon. Default `"phone"`. */
  platform?: "phone" | "tablet" | "desktop" | "web" | "terminal" | undefined;
  /** An icon of your own instead of the platform's. `null` leaves it out. */
  icon?: ReactNode | undefined;
  /** Default `"solid"`. */
  variant?: "solid" | "outline" | "soft" | undefined;
  /** At least 36, 44 or 52px high. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** A short mark after the words, such as "Beta". */
  badge?: string | undefined;
  /**
   * A QR code with the same address. On a computer the button then opens it, because the app belongs on
   * another device. The link stays beside the code.
   */
  qr?: ReactNode | undefined;
  /** Opens the link in a new tab, and says so. Default `false`, or `true` with `target="_blank"`. */
  newTab?: boolean | undefined;
  /** What it is for, so that `AppStoreButtons` can put it first there. */
  system?: AppStoreSystem | readonly AppStoreSystem[] | undefined;
  /** The other words, for another language. */
  labels?: Partial<AppStoreButtonLabels> | undefined;
  /** An official badge instead of our look. It gets the clear space round it, and names the link. */
  children?: ReactNode | undefined;
}

export type AppStoreButtonProps = AppStoreButtonOwnProps &
  Omit<PartProps<"a">, keyof AppStoreButtonOwnProps>;

const icons: Record<NonNullable<AppStoreButtonOwnProps["platform"]>, LucideIcon> = {
  phone: SmartphoneIcon,
  tablet: TabletIcon,
  desktop: MonitorIcon,
  web: GlobeIcon,
  terminal: SquareTerminalIcon,
};

const variantClasses = {
  solid: "border-transparent bg-foreground text-background hover:bg-foreground/85",
  outline: "border-input bg-background text-foreground hover:bg-muted",
  soft: "border-transparent bg-muted text-foreground hover:bg-[color-mix(in_oklab,--theme(--color-muted)_93%,--theme(--color-foreground))]",
};

const sizeClasses = {
  sm: "min-h-(--glowyx-app-store-button-height,--spacing(9)) gap-2 px-3 py-0.5 [&_svg:not([class*='size-'])]:size-4.5",
  md: "min-h-(--glowyx-app-store-button-height,--spacing(11)) gap-2.5 px-3.5 py-1 [&_svg:not([class*='size-'])]:size-5.5",
  lg: "min-h-(--glowyx-app-store-button-height,--spacing(13)) gap-3 px-4 py-1.5 [&_svg:not([class*='size-'])]:size-6.5",
};
const labelClasses = { sm: "text-[0.625rem]", md: "text-[0.6875rem]", lg: "text-xs" };
const titleClasses = { sm: "text-sm", md: "text-base", lg: "text-lg" };

const defaultLabels: AppStoreButtonLabels = {
  comingSoon: "Coming soon",
  newTab: "opens in a new tab",
  scan: "Point the camera of your phone at the code to open the page.",
  open: "Open the page here",
};

/**
 * Leads to your app for a phone or a computer, in a neutral look. Without an address it is a text that
 * says "Coming soon", and not a link that leads nowhere.
 */
export const AppStoreButton = forwardRef<HTMLElement, AppStoreButtonProps>(function AppStoreButton(
  {
    title,
    label = "Get it for",
    platform = "phone",
    icon,
    variant = "solid",
    size = "md",
    badge,
    qr,
    target,
    newTab = target === "_blank",
    system = [],
    labels,
    href,
    rel,
    render,
    onClick,
    className,
    children,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  // A router's link may name its place in another way, such as `to`.
  const leads = href != null || render !== undefined;
  // A server and a phone have the link. Somebody at a computer wants the app on the other device.
  const isComputer = useMediaQuery("(min-width: 48rem) and (pointer: fine)");
  const hasCode = isComputer && leads && qr != null;

  const element = useRef<HTMLElement>(null);
  const setElement = useMergedRefs(ref, element);
  // The link of a server's page becomes a button when the page wakes up. Whoever had reached it with
  // the keyboard by then stays there.
  const hadFocus = useRef(false);
  useIsomorphicLayoutEffect(() => {
    const { activeElement: active, body } = element.current?.ownerDocument ?? {};
    // Nobody has it now: the link had it, or it would be elsewhere.
    const isLost = !active || active === body;
    if (hasCode && hadFocus.current && isLost) element.current?.focus({ preventScroll: true });
    hadFocus.current = !hasCode && active === element.current;
  }, [hasCode]);

  const small = leads ? label : words.comingSoon;
  const Icon = icons[platform];
  const content = children ?? (
    <>
      {icon !== null && (
        <span aria-hidden="true" data-slot="app-store-button-icon" className="flex shrink-0">
          {icon ?? <Icon strokeWidth={1.75} />}
        </span>
      )}
      {/* The spaces keep the words apart in the link's name; a column doesn't draw them. */}
      <span
        data-slot="app-store-button-text"
        className="flex min-w-0 flex-col text-start wrap-anywhere"
      >
        <span
          data-slot="app-store-button-label"
          className={cn("leading-[1.25]", leads && "opacity-80", labelClasses[size])}
        >
          {small}
        </span>{" "}
        <span
          data-slot="app-store-button-title"
          className={cn("font-semibold leading-[1.25]", titleClasses[size])}
        >
          {title}
        </span>
      </span>
      {badge && (
        <>
          {" "}
          <span
            data-slot="app-store-button-badge"
            className="ms-auto shrink-0 rounded-full border border-current/40 px-1.5 font-medium text-[0.6875rem] leading-4"
          >
            {badge}
          </span>
        </>
      )}
    </>
  );

  const classes = cn(
    "glowyx relative box-border inline-flex max-w-full items-center rounded-(--glowyx-app-store-button-radius,--theme(--radius-xl)) align-middle no-underline",
    children
      ? // The clear space that the owners of badges ask for, or most of them: a quarter of the height.
        "p-2.5 [&_:is(img,svg)]:block [&_:is(img,svg)]:h-auto [&_:is(img,svg)]:max-w-full"
      : ["border", sizeClasses[size]],
    leads
      ? [
          "cursor-(--glowyx-cursor-action,pointer) focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
          "transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none",
          !children && ["hover:forced-colors:border-[Highlight]", variantClasses[variant]],
        ]
      : [
          "cursor-default",
          !children &&
            "border-input border-dashed text-muted-foreground forced-colors:text-[GrayText]",
        ],
  );
  const own = {
    "data-variant": variant,
    "data-size": size,
    "data-system": [system].flat().join(" ") || undefined,
    "data-state": leads ? undefined : "coming-soon",
  };

  const link = usePart(
    leads ? "a" : "span",
    "app-store-button",
    classes,
    {
      ...(props as PartProps<"a">),
      className,
      render: leads ? render : undefined,
      onClick: leads ? onClick : undefined,
      children: (
        <>
          {content}
          {newTab && leads && (
            <>
              {" "}
              <span data-slot="app-store-button-note" className="sr-only">
                {`(${words.newTab})`}
              </span>
            </>
          )}
        </>
      ),
    },
    setElement,
    {
      ...own,
      // Left out rather than undefined, which would take away what a router's link has set itself.
      ...(href != null && { href }),
      ...(leads && (newTab ? { target: "_blank", rel: rel ?? "noopener" } : { target, rel })),
    },
  );
  if (!hasCode) return link;

  return (
    <Popover>
      <PopoverTrigger
        {...(props as ComponentPropsWithoutRef<"button">)}
        {...own}
        ref={setElement as ForwardedRef<HTMLButtonElement>}
        data-slot="app-store-button"
        className={cn("m-0 font-[inherit]", classes, className)}
      >
        {content}
      </PopoverTrigger>
      <PopoverContent size="sm" className="items-center text-center">
        <PopoverTitle>{`${label} ${title}`}</PopoverTitle>
        {/* Always dark on light: many cameras can't read a code the other way round. */}
        <div
          data-slot="app-store-button-code"
          className="light flex size-44 items-center justify-center rounded-lg bg-card p-3 text-card-foreground [&>:is(svg,img,canvas)]:size-full"
        >
          {qr}
        </div>
        <PopoverDescription className="text-pretty">{words.scan}</PopoverDescription>
        <Link
          data-slot="app-store-button-link"
          standalone
          href={href}
          rel={rel}
          target={target}
          newTab={newTab}
          newTabLabel={words.newTab}
          render={render}
          onClick={onClick}
          className="text-sm"
        >
          {words.open}
        </Link>
      </PopoverContent>
    </Popover>
  );
});

export interface AppStoreButtonsOwnProps {
  /**
   * Puts the buttons for the visitor's system first, once the page has woken up. It is a guess from what
   * the browser says, so it hides none, and keeps your order for a system it doesn't know. Default `false`.
   */
  suggest?: boolean | undefined;
}

export type AppStoreButtonsProps = AppStoreButtonsOwnProps & ComponentPropsWithoutRef<"div">;

/** What the browser says it runs on. Android calls itself Linux as well, so it is asked for first. */
function systemOf(browser: Navigator): AppStoreSystem | undefined {
  const { userAgentData } = browser as Navigator & { userAgentData?: { platform?: string } };
  const said = `${userAgentData?.platform || browser.userAgent}`;
  if (/android/i.test(said)) return "android";
  if (/iphone|ipad|ipod/i.test(said)) return "ios";
  // A tablet by Apple says that it is a Mac, and no Mac has a touch screen.
  if (/mac/i.test(said)) return browser.maxTouchPoints > 1 ? "ios" : "macos";
  if (/windows/i.test(said)) return "windows";
  return /linux|x11|chrom(e|ium) ?os|cros/i.test(said) ? "linux" : undefined;
}

/** Several of them side by side, all of the same width. */
export const AppStoreButtons = forwardRef<HTMLDivElement, AppStoreButtonsProps>(
  function AppStoreButtons({ suggest = false, className, children, ...props }, ref) {
    const root = useRef<HTMLDivElement>(null);
    const setRoot = useMergedRefs(ref, root);
    const [first, setFirst] = useState<AppStoreSystem>();
    useIsomorphicLayoutEffect(() => {
      const box = root.current;
      // Nothing moves away from under somebody who is in it already.
      if (!suggest || !box || box.contains(box.ownerDocument.activeElement)) return;
      setFirst(systemOf(navigator));
    }, [suggest]);

    const isFirst = (child: ReactNode) =>
      suggest &&
      first !== undefined &&
      isValidElement<AppStoreButtonOwnProps>(child) &&
      [child.props.system].flat().includes(first);
    // It gives every child a key, so that they move and aren't made anew.
    const all = Children.toArray(children);
    return (
      <div
        ref={setRoot}
        data-slot="app-store-buttons"
        className={cn(
          "grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),13rem))] gap-(--glowyx-app-store-button-gap,--spacing(3)) [&>*]:w-full",
          className,
        )}
        {...props}
      >
        {all.filter(isFirst)}
        {all.filter((child) => !isFirst(child))}
      </div>
    );
  },
);
