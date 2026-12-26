import { cn } from "cn";
import { Children, type ForwardedRef, forwardRef, type ReactNode, useId } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { linkTo } from "../../lib/script-address.js";
import { Avatar, AvatarFallback } from "./avatar.js";
import { Callout } from "./callout.js";
import { Separator } from "./separator.js";

/**
 * What the screens for signing in, signing up and coming back are made of. Only AuthProviders needs a
 * script and has a file of its own, so that a server draws the rest. The parts read how the page is
 * aligned from its data attributes, through `group/auth-page`, and not from a context.
 */

export {
  type AuthProviderOption,
  AuthProviders,
  type AuthProvidersLabels,
  type AuthProvidersOwnProps,
  type AuthProvidersProps,
} from "./auth-providers.js";

/** A link in a line of small text. Its line tells it from the words around it, as the colour alone may not. */
const linkClasses =
  "rounded-xs font-medium text-foreground underline decoration-foreground/40 underline-offset-4 hover:decoration-current focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

export interface AuthPageOwnProps {
  /** Where the panel stands. Default `"center"`. */
  align?: "center" | "start" | undefined;
  /**
   * Where the title and the lines around the form stand in it. At the start they line up with the labels
   * of the fields. Default as `align`.
   */
  words?: "center" | "start" | undefined;
  /** What lies behind everything, such as an effect or a picture. Decoration only: it is hidden from screen readers. */
  background?: ReactNode | undefined;
}

export type AuthPageProps = AuthPageOwnProps & PartProps<"main">;

/**
 * The page around an AuthPanel, at least as high as the window. What is higher than that starts at the
 * top and scrolls. On a phone the panel stands near the top, so that the keyboard leaves the button in
 * view. In a page that has its `main` already, pass `render={<div />}`.
 */
export const AuthPage = forwardRef<HTMLElement, AuthPageProps>(function AuthPage(
  { align = "center", words = align, background, children, ...props },
  ref,
) {
  const hasBackground = background != null && background !== false;
  return usePart(
    "main",
    "auth-page",
    cn(
      "group/auth-page @container/auth-page relative isolate flex min-h-svh w-full min-w-0 flex-col bg-background text-foreground",
      "pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]",
    ),
    {
      ...props,
      children: (
        <>
          {hasBackground && (
            <div
              aria-hidden="true"
              data-slot="auth-page-background"
              className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
            >
              {background}
            </div>
          )}
          {/* By margins: with align-items, what is higher than the page would lose its top edge, where
              nobody can scroll to. */}
          <div
            data-slot="auth-page-content"
            className={cn(
              "my-auto flex w-full min-w-0 flex-col gap-6 px-4 @max-[30rem]/auth-page:mt-0",
              align === "center" ? "items-center" : "items-start @3xl/auth-page:px-12",
            )}
          >
            {children}
          </div>
        </>
      ),
    },
    ref,
    {
      "data-align": align,
      "data-words": words,
      "data-background": hasBackground ? "" : undefined,
    },
  );
});

export interface AuthPanelOwnProps {
  /**
   * `card` is a surface with a line around it, which goes on a phone, where the page is the surface.
   * `plain` has none, for a page that brings its own. Default `"card"`.
   */
  surface?: "card" | "plain" | undefined;
  /** How wide it is at most: 22, 26 or 34rem. Default `"sm"`. */
  size?: "sm" | "md" | "lg" | undefined;
}

export type AuthPanelProps = AuthPanelOwnProps & PartProps<"div">;

const panelSizes = { sm: "max-w-88", md: "max-w-104", lg: "max-w-136" };
const panelPadding = { sm: "p-6", md: "p-8", lg: "p-8" };

const panelCard = [
  "rounded-xl border border-border bg-card text-card-foreground",
  // A wide shadow in light. On a dark ground none can be seen: there the upper edge catches the light.
  "shadow-[0_1.5rem_4rem_-1.5rem_color-mix(in_oklab,var(--foreground)_calc((1-var(--glow-dark,0))*22%),transparent),inset_0_1px_0_color-mix(in_oklab,var(--primary)_calc(var(--glow-dark,0)*45%),transparent)]",
  "@max-[30rem]/auth-page:p-5",
  // Without a background behind it. With one the words need the panel's own ground.
  "group-not-data-background/auth-page:@max-[30rem]/auth-page:rounded-none group-not-data-background/auth-page:@max-[30rem]/auth-page:border-0 group-not-data-background/auth-page:@max-[30rem]/auth-page:bg-transparent group-not-data-background/auth-page:@max-[30rem]/auth-page:p-0 group-not-data-background/auth-page:@max-[30rem]/auth-page:shadow-none",
].join(" ");

/** Holds the header, the ways to sign in and the form. What belongs to neither goes after it. */
export const AuthPanel = forwardRef<HTMLElement, AuthPanelProps>(function AuthPanel(
  { surface = "card", size = "sm", ...props },
  ref,
) {
  return usePart(
    "div",
    "auth-panel",
    cn(
      "relative flex w-full min-w-0 flex-col gap-6",
      panelSizes[size],
      surface === "card" && [panelPadding[size], panelCard],
    ),
    props,
    ref,
    { "data-surface": surface, "data-size": size },
  );
});

export type AuthErrandProps = PartProps<"div">;

/**
 * What the way is for, on the first line of an AuthPanel: the invitation somebody follows, or the page
 * they wanted to open. It stays there on every step, so that nobody loses sight of it. An icon in it is
 * as high as its line. Without anything in it, leave it out.
 */
export const AuthErrand = forwardRef<HTMLElement, AuthErrandProps>(function AuthErrand(props, ref) {
  return usePart(
    "div",
    "auth-errand",
    // The line is cut like the edge of a ticket: what stands above it comes from an earlier page.
    "wrap-anywhere flex min-w-0 items-start gap-2 border-border border-b border-dashed pb-4 font-medium text-muted-foreground text-sm leading-5 [&>svg]:size-4 [&>svg]:h-5 [&>svg]:shrink-0",
    props,
    ref,
  );
});

export type AuthHeaderProps = PartProps<"div">;

/** Holds a logo, the title and a line about it. They stand where the page's `words` do. */
export const AuthHeader = forwardRef<HTMLElement, AuthHeaderProps>(function AuthHeader(props, ref) {
  return usePart(
    "div",
    "auth-header",
    cn(
      "flex min-w-0 flex-col items-start gap-1.5 text-start",
      "group-data-[words=center]/auth-page:items-center group-data-[words=center]/auth-page:text-center",
      // The logo, or a picture, stands off the words.
      "[&>:not([data-slot=auth-title],[data-slot=auth-description])]:mb-3",
    ),
    props,
    ref,
  );
});

export type AuthTitleProps = PartProps<"h1">;

/** The page's `h1`. In a dialog, or on a page that has one, pass `render={<h2 />}`. */
export const AuthTitle = forwardRef<HTMLElement, AuthTitleProps>(function AuthTitle(props, ref) {
  return usePart(
    "h1",
    "auth-title",
    "wrap-anywhere max-w-full text-balance rounded-xs font-bold text-xl leading-snug tracking-tight focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring",
    props,
    ref,
  );
});

export type AuthDescriptionProps = PartProps<"p">;

export const AuthDescription = forwardRef<HTMLElement, AuthDescriptionProps>(
  function AuthDescription(props, ref) {
    return usePart(
      "p",
      "auth-description",
      "wrap-anywhere max-w-full text-pretty text-muted-foreground text-sm leading-6",
      props,
      ref,
    );
  },
);

export interface AuthDividerOwnProps {
  /** The words in the line. Default `"or"`. */
  children?: ReactNode | undefined;
}

export type AuthDividerProps = AuthDividerOwnProps & Omit<PartProps<"div">, "children">;

/** Between two ways to sign in. The words are read, the line isn't. */
export const AuthDivider = forwardRef<HTMLDivElement, AuthDividerProps>(function AuthDivider(
  { children = "or", ...props },
  ref,
) {
  return (
    <Separator ref={ref} {...props} data-slot="auth-divider">
      <span data-slot="auth-divider-label">{children}</span>
    </Separator>
  );
});

export interface AuthNoticeOwnProps {
  /** An error is read at once, the others when it is quiet. Default `"error"`. */
  tone?: "error" | "info" | "success" | undefined;
  /**
   * The word that a screen reader reads first, since it can't see the colour. Default `"Error:"` for an
   * error and none for the others. Null reads none.
   */
  toneLabel?: string | null | undefined;
  /** What to say. Nothing, `null` or `""` while there is nothing: it then takes no room. */
  children?: ReactNode | undefined;
}

export type AuthNoticeProps = AuthNoticeOwnProps & Omit<PartProps<"div">, "children">;

/**
 * What the server said to the whole form. Keep it in the page, also while it is empty: a screen reader
 * doesn't read a message that comes together with the element around it. It never takes the focus.
 */
export const AuthNotice = forwardRef<HTMLElement, AuthNoticeProps>(function AuthNotice(
  { tone = "error", toneLabel, children, ...props },
  ref,
) {
  const isEmpty = Children.toArray(children).every((child) => child === "");
  const callout = !isEmpty && (
    <Callout tone={tone} toneLabel={toneLabel} size="sm">
      {children}
    </Callout>
  );
  return usePart(
    "div",
    "auth-notice",
    // Out of the flow, or it would leave a gap. Hidden, nothing in it would be read later.
    isEmpty ? "absolute size-0 overflow-hidden" : "min-w-0",
    {
      ...props,
      children: (
        <>
          <div role="alert" data-slot="auth-notice-alert">
            {tone === "error" && callout}
          </div>
          <div role="status" data-slot="auth-notice-status">
            {tone !== "error" && callout}
          </div>
        </>
      ),
    },
    ref,
    { "data-tone": tone },
  );
});

/** It wraps after the @ first: the rest is the part that people have to look at. */
const wrapping = (address: string) => {
  const end = address.lastIndexOf("@") + 1;
  return (
    <>
      {address.slice(0, end)}
      {end > 0 && <wbr />}
      {/* A block of its own, or it would break at the hyphen of a long domain before that. */}
      <span data-slot="auth-address-domain" className="inline-block max-w-full">
        {address.slice(end)}
      </span>
    </>
  );
};

export interface AuthAddressOwnProps {
  /** The address, whole. It is never cut short. */
  children: string;
}

export type AuthAddressProps = AuthAddressOwnProps & Omit<PartProps<"bdi">, "children">;

/**
 * An email address in a sentence, such as "We wrote to ada@example.com", where people have to see a slip
 * in it. It reads from left to right in every language.
 */
export const AuthAddress = forwardRef<HTMLElement, AuthAddressProps>(function AuthAddress(
  { children, ...props },
  ref,
) {
  return usePart(
    "bdi",
    "auth-address",
    "wrap-anywhere font-medium text-foreground",
    { ...props, children: wrapping(children) },
    ref,
  );
});

export interface AuthIdentityOwnProps {
  /** Who is signing in: the address, or the name of the account. */
  value: string;
  /** A second line, such as "through Northpass". */
  detail?: ReactNode | undefined;
  /** Where one can enter another address. */
  changeHref?: string | undefined;
  /** Called to enter another one on this page, in place of `changeHref`. */
  onSwitch?: (() => void) | undefined;
  /** The words of that link or button. Default `"Change"`. */
  changeLabel?: string | undefined;
  /** An Avatar at the start. Default a person. Null shows none. */
  avatar?: ReactNode | undefined;
  /** The name under which the form sends `value`. Default `"username"`. */
  name?: string | undefined;
}

export type AuthIdentityProps = AuthIdentityOwnProps & Omit<PartProps<"div">, "children">;

const nobody = (
  <Avatar size="sm">
    <AvatarFallback>{""}</AvatarFallback>
  </Avatar>
);

/**
 * Who it is about, above a password or a code. It goes into the form, before the password: a hidden
 * field in it tells password managers whose password that is, or they save one without a name.
 */
export const AuthIdentity = forwardRef<HTMLElement, AuthIdentityProps>(function AuthIdentity(
  {
    value,
    detail,
    changeHref,
    onSwitch,
    changeLabel = "Change",
    avatar = nobody,
    name = "username",
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const id = useId();
  const change = {
    "data-slot": "auth-identity-change",
    "aria-describedby": id,
    className: cn(
      linkClasses,
      "wrap-anywhere inline-flex min-h-6 min-w-0 cursor-(--glowyx-cursor-action,pointer) items-center text-start",
    ),
  };
  return usePart(
    "div",
    "auth-identity",
    "relative flex min-w-0 items-center gap-3 rounded-md border border-border bg-muted/50 px-3 py-2 text-foreground text-sm",
    {
      ...props,
      children: (
        <>
          {avatar}
          {/* What wraps goes under the address, and not under the picture. */}
          <div
            data-slot="auth-identity-body"
            className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1"
          >
            <span data-slot="auth-identity-text" className="flex min-w-0 flex-[1_1_9rem] flex-col">
              {/* An address is written from left to right in every language. */}
              <bdi id={id} data-slot="auth-identity-value" className="wrap-anywhere font-medium">
                {wrapping(value)}
              </bdi>
              {detail != null && detail !== false && (
                <span
                  data-slot="auth-identity-detail"
                  className="wrap-anywhere text-muted-foreground text-xs"
                >
                  {detail}
                </span>
              )}
            </span>
            {onSwitch !== undefined ? (
              <button type="button" onClick={() => onSwitch()} {...change}>
                {changeLabel}
              </button>
            ) : (
              changeHref !== undefined && (
                <a {...linkTo(changeHref)} {...change}>
                  {changeLabel}
                </a>
              )
            )}
          </div>
          {/* Clipped and not hidden: some managers pass over a field that isn't drawn. */}
          <input
            type="text"
            data-slot="auth-identity-username"
            name={name}
            value={value}
            autoComplete="username"
            readOnly
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
          />
        </>
      ),
    },
    ref,
  );
});

export interface AuthSwitchOwnProps {
  /** Whom it is for: "New to Tolmere?" */
  question: ReactNode;
  /** The words of the link, such as "Create an account". Without `href`, a link or a button of your own. */
  action: ReactNode;
  /** Where the other screen is. */
  href?: string | undefined;
}

export type AuthSwitchProps = AuthSwitchOwnProps & Omit<PartProps<"p">, "children">;

/** The line that leads to the other screen, from signing in to signing up and back. */
export const AuthSwitch = forwardRef<HTMLElement, AuthSwitchProps>(function AuthSwitch(
  { question, action, href, ...props },
  ref,
) {
  return usePart(
    "p",
    "auth-switch",
    "wrap-anywhere max-w-full text-start text-muted-foreground text-sm leading-6 group-data-[words=center]/auth-page:text-center",
    {
      ...props,
      children: (
        <>
          <span data-slot="auth-switch-question">{question}</span>{" "}
          {href === undefined ? (
            action
          ) : (
            <a {...linkTo(href)} data-slot="auth-switch-action" className={linkClasses}>
              {action}
            </a>
          )}
        </>
      ),
    },
    ref,
  );
});

export type AuthLegalProps = PartProps<"p">;

/** The small print about terms and privacy, with plain links in it. */
export const AuthLegal = forwardRef<HTMLElement, AuthLegalProps>(function AuthLegal(props, ref) {
  return usePart(
    "p",
    "auth-legal",
    cn(
      "wrap-anywhere w-full max-w-88 text-pretty text-start text-muted-foreground text-xs leading-5 group-data-[words=center]/auth-page:text-balance group-data-[words=center]/auth-page:text-center",
      "[:where(&)_:where(a:not([data-slot],.glowyx))]:text-inherit [:where(&)_:where(a:not([data-slot],.glowyx))]:underline [:where(&)_:where(a:not([data-slot],.glowyx))]:underline-offset-4",
    ),
    props,
    ref,
  );
});
