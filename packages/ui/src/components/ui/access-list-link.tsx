"use client";

import { cn } from "cn";
import { LinkIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, useEffect, useRef } from "react";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type AccessLink,
  type AccessListLabels,
  type AccessRight,
  accessDay,
  accessListLabels,
} from "../../lib/access-list-rules.js";
import { AccessRightSelect } from "./access-list.js";
import { CopyField } from "./copy-field.js";
import { Switch } from "./switch.js";

type Size = "sm" | "md" | "lg";
const sizes = { sm: "text-[0.8125rem]/5", md: "text-sm", lg: "text-base" };

export interface AccessListLinkOwnProps {
  /** The link: `right` is `null` while only the people on the list get in. */
  link: AccessLink;
  /** What the link can give. */
  rights: readonly AccessRight[];
  /** Runs with the link as it should be. A rejected promise shows its message. */
  onLinkChange?: ((next: AccessLink) => unknown) | undefined;
  /** Default `"md"`. */
  size?: Size | undefined;
  /** The language of days. Default the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<AccessListLabels> | undefined;
}

export type AccessListLinkProps = Omit<
  PartProps<"div">,
  keyof AccessListLinkOwnProps | "children"
> &
  AccessListLinkOwnProps;

/** The link to the thing: who gets in with it, and the address to copy. */
export const AccessListLink = forwardRef<HTMLDivElement, AccessListLinkProps>(
  function AccessListLink(
    { link, rights, onLinkChange, size = "md", locale: given, labels, className, ...props },
    ref,
  ) {
    const words = { ...accessListLabels, ...labels };
    const locale = useFormatLocale(given);
    // The latest change counts, and a late answer to an older one says nothing.
    const action = useAsyncAction(
      async (_, next: AccessLink) => {
        await onLinkChange?.(next);
      },
      { overlap: "replace" },
    );
    const isOpen = link.right !== null;
    const root = useRef<HTMLDivElement>(null);
    const merged = useMergedRefs(root, ref);
    // A link that is closed from outside takes the address and the switch with it.
    useFocusHandover(root, `${isOpen} ${!onLinkChange}`, () =>
      root.current?.querySelector<HTMLElement>("[role=combobox], input"),
    );
    // What was refused is no longer news once the link is another.
    const { reset } = action;
    // biome-ignore lint/correctness/useExhaustiveDependencies: it runs when the link changes
    useEffect(() => reset(), [reset, link.right, link.password]);

    return usePart(
      "div",
      "access-list-link",
      cn("flex w-full min-w-0 flex-col items-start gap-2 wrap-anywhere", sizes[size]),
      {
        className,
        "aria-busy": action.pending || undefined,
        ...props,
        children: (
          <>
            <div data-slot="access-list-line" className="flex flex-wrap items-center gap-2">
              <LinkIcon data-slot="access-list-icon" aria-hidden="true" className="size-4" />
              <span data-slot="access-list-text" className="font-medium">
                {words.link}
              </span>
              {onLinkChange ? (
                <AccessRightSelect
                  name={words.link}
                  none={words.linkOff}
                  value={link.right ?? ""}
                  rights={rights}
                  size={size}
                  onChange={(right) => action.run({ ...link, right: right || null })}
                />
              ) : (
                <span data-slot="access-list-fixed">
                  {isOpen
                    ? (rights.find((each) => each.id === link.right)?.label ?? link.right)
                    : words.linkOff}
                </span>
              )}
            </div>
            {isOpen && (
              <>
                <CopyField size={size} label={words.address} value={link.url} />
                {onLinkChange ? (
                  <div data-slot="access-list-line" className="flex flex-wrap items-center gap-2">
                    <Switch
                      aria-label={words.password}
                      checked={link.password ?? false}
                      onCheckedChange={(password) => action.run({ ...link, password })}
                    />
                    <span data-slot="access-list-text" aria-hidden="true">
                      {words.password}
                    </span>
                  </div>
                ) : (
                  link.password && <p data-slot="access-list-detail">{words.password}</p>
                )}
              </>
            )}
            {isOpen && link.until !== undefined && (
              <p data-slot="access-list-detail" suppressHydrationWarning>
                {words.until(accessDay(link.until, locale))}
              </p>
            )}
            {action.error !== null && (
              <p data-slot="access-list-failed" role="alert" className="text-destructive">
                {(action.error as Error).message || words.failed}
              </p>
            )}
          </>
        ),
      },
      merged as ForwardedRef<HTMLElement>,
      { "data-open": isOpen ? "" : undefined },
    );
  },
);
