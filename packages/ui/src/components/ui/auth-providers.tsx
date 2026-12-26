"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode, useEffect, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { linkTo } from "../../lib/script-address.js";
import { Button } from "./button.js";

/** An account that people have elsewhere and can sign in with. */
export interface AuthProviderOption {
  id: string;
  name: string;
  /**
   * Its mark, from the files that the provider gives out for this: marks are trademarks, and most
   * providers say how theirs may look. Without one, the first letter of the name stands there.
   */
  icon?: ReactNode | undefined;
  /**
   * Where signing in with it begins, on your server. It is a link then, which works before the script
   * is there and opens in a new tab. Without it, a press calls `onProviderSelect`.
   */
  href?: string | undefined;
}

export interface AuthProvidersLabels {
  /** The name of the group. Default `"Accounts you can continue with"`. */
  group: string;
  /** The name of a button. Default `"Continue with Northpass"`. */
  continueWith: (name: string) => string;
  /** Beside the one used last, and a part of its name. Default `"Last used"`. */
  lastUsed: string;
  /** The button that shows the rest. Default `"3 more ways"`. */
  more: (count: number) => string;
}

const words: AuthProvidersLabels = {
  group: "Accounts you can continue with",
  continueWith: (name) => `Continue with ${name}`,
  lastUsed: "Last used",
  more: (count) => `${count} more ways`,
};

export interface AuthProvidersOwnProps {
  providers: readonly AuthProviderOption[];
  /**
   * Called when a provider without an `href` is pressed. Its button is busy from then on: until a
   * promise that this returns is settled, or else until the page is left and somebody comes back to it.
   */
  onProviderSelect?: ((id: string) => unknown) | undefined;
  /**
   * The id of the one this person used last, which gets a mark. It stands first if you know it as the
   * page is made, from a cookie. When it comes later nothing moves, so that nobody presses another.
   */
  lastUsed?: string | undefined;
  /** One below the other with the whole sentence, or two in a row with the name alone. Default `"stack"`. */
  layout?: "stack" | "grid" | undefined;
  /** How many stand there before the rest is behind a button. One alone is never hidden. Default `4`. */
  limit?: number | undefined;
  /** The id of the one that is busy, when you keep that yourself. `null` for none. */
  pendingId?: string | null | undefined;
  /** The words, for another language. */
  labels?: Partial<AuthProvidersLabels> | undefined;
}

export type AuthProvidersProps = AuthProvidersOwnProps &
  Omit<PartProps<"div">, keyof AuthProvidersOwnProps | "children">;

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";

/** As a Field's: 40px high, and higher when a name takes two lines. */
const wayClasses = "relative h-auto min-h-10 w-full min-w-0 whitespace-normal py-2 leading-5";

/** Buttons and links to sign in with an account that somebody has already. Draws nothing without providers. */
export const AuthProviders = forwardRef<HTMLElement, AuthProvidersProps>(function AuthProviders(
  {
    providers,
    onProviderSelect,
    lastUsed,
    layout = "stack",
    limit = 4,
    pendingId,
    labels,
    ...props
  },
  forwardedRef: ForwardedRef<HTMLElement>,
) {
  const say = { ...words, ...labels };
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);

  // Only what is known at the start may set the order.
  const [first] = useState(lastUsed);
  const ordered = [
    ...providers.filter(({ id }) => id === first),
    ...providers.filter(({ id }) => id !== first),
  ];
  const [isOpen, setIsOpen] = useState(false);
  // The button would take the room of the one that it hides.
  const isWhole = isOpen || ordered.length <= limit + 1;
  const shown = isWhole ? ordered : ordered.slice(0, limit);

  // The button for the rest is gone, and the focus goes on to the first that it has brought.
  const focusOn = useRef<number | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (focusOn.current === null) return;
    const ways = root.current?.querySelectorAll<HTMLElement>("[data-provider]");
    ways?.[focusOn.current]?.focus();
    focusOn.current = null;
  });

  const [pressed, setPressed] = useState<string | null>(null);
  const busyId = pendingId === undefined ? pressed : pendingId;
  /** Counts the presses: only the end of the last one says anything about its button. */
  const turn = useRef(0);
  const press = (id: string) => {
    turn.current += 1;
    const own = turn.current;
    const settle = () => {
      if (turn.current === own) setPressed(null);
    };
    if (!onProviderSelect) return;
    setPressed(id);
    let result: unknown;
    try {
      result = onProviderSelect(id);
    } catch (error) {
      settle();
      throw error;
    }
    // What it throws goes on to whoever listens for errors: the caller's promise is still theirs.
    if (isPromise(result)) void Promise.resolve(result).finally(settle);
  };

  useEffect(() => {
    // Back from the provider with the back button: the browser shows the page as it was left.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setPressed(null);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const isGrid = layout === "grid";
  const content = ({ id, name, icon }: AuthProviderOption, isBusy: boolean) => (
    <>
      {!isBusy && (
        <span
          aria-hidden="true"
          data-slot="auth-provider-icon"
          className={cn(
            "flex size-5 shrink-0 items-center justify-center overflow-hidden",
            icon == null
              ? "rounded-sm bg-foreground/10 font-semibold text-[0.6875rem] leading-none forced-colors:border"
              : "[&>*]:size-full!",
          )}
        >
          {icon ?? (initialsOf(name).slice(0, 1) || "?")}
        </span>
      )}
      {isGrid ? (
        <>
          <span data-slot="auth-provider-name" className="sr-only">
            {say.continueWith(name)}
          </span>
          <span
            aria-hidden="true"
            data-slot="auth-provider-short"
            className="wrap-anywhere min-w-0"
          >
            {name}
          </span>
        </>
      ) : (
        <span data-slot="auth-provider-name" className="wrap-anywhere min-w-0 flex-1 text-start">
          {say.continueWith(name)}
        </span>
      )}{" "}
      {id === lastUsed && (
        <span
          data-slot="auth-provider-last"
          className={cn(
            "shrink-0 rounded-full border border-border bg-secondary px-2 font-medium text-secondary-foreground text-xs leading-5",
            // On the edge of its button: beside the name there is no room.
            isGrid && "absolute end-2 top-0 -translate-y-1/2 leading-4",
          )}
        >
          {say.lastUsed}
        </span>
      )}
    </>
  );

  const group = usePart(
    "div",
    "auth-providers",
    "@container/auth-providers w-full min-w-0",
    {
      ...props,
      children: (
        <div
          data-slot="auth-providers-list"
          className={cn(
            "grid gap-2",
            isGrid &&
              "gap-y-3 @min-[15rem]/auth-providers:grid-cols-2 @min-[15rem]/auth-providers:[&>:last-child:nth-child(odd)]:col-span-2",
          )}
        >
          {shown.map((provider) => {
            const { id, href } = provider;
            const isBusy = id === busyId;
            if (href !== undefined) {
              return (
                <a
                  key={id}
                  {...linkTo(href)}
                  data-provider={id}
                  aria-busy={isBusy || undefined}
                  className={cn(buttonVariants({ variant: "outline" }), wayClasses, "px-4")}
                >
                  {content(provider, false)}
                </a>
              );
            }
            return (
              <Button
                key={id}
                variant="outline"
                data-provider={id}
                loading={isBusy}
                onClick={() => press(id)}
                className={cn(wayClasses, "px-4 [&>[data-slot=button-spinner]]:size-5!")}
              >
                {content(provider, isBusy)}
              </Button>
            );
          })}
          {!isWhole && (
            <Button
              variant="ghost"
              data-slot="auth-providers-more"
              className={cn(wayClasses, "text-muted-foreground")}
              onClick={() => {
                focusOn.current = shown.length;
                setIsOpen(true);
              }}
            >
              {say.more(ordered.length - shown.length)}
              <ChevronDownIcon aria-hidden="true" />
            </Button>
          )}
        </div>
      ),
    },
    ref,
    { role: "group", "aria-label": say.group, "data-layout": layout },
  );
  return ordered.length > 0 ? group : null;
});
