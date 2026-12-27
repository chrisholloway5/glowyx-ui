"use client";

import { cn } from "cn";
import { LinkIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, useEffect, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { accessDay } from "../../lib/access-day.js";
import { AccessRightSelect } from "../../lib/access-list-parts.js";
import {
  type AccessLink,
  type AccessListLabels,
  type AccessRight,
  type AccessSize,
  accessListLabels,
  accessSizes,
  isPromise,
} from "../../lib/access-list-rules.js";
import { refusalText, runOrRefuse } from "../../lib/refusal-text.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { CopyField, type CopyFieldLabels } from "./copy-field.js";
import { Field, FieldLabel } from "./field.js";
import { Spinner } from "./spinner.js";
import { Switch } from "./switch.js";

export interface AccessListLinkOwnProps {
  /** The link: `right` is `null` while only the people on the list get in. */
  link: AccessLink;
  /** What the link can give. */
  rights: readonly AccessRight[];
  /** Runs with the link as it should be. A rejected promise shows its message. */
  onLinkChange?: ((next: AccessLink) => unknown) | undefined;
  /** Default `"md"`. */
  size?: AccessSize | undefined;
  /** The language of days. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose day it is. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server, for a link that has ended. Default none. */
  now?: InstantLike | undefined;
  /** The words, for another language. */
  labels?: Partial<AccessListLabels> | undefined;
  /** The words of the field that copies the address, for another language. */
  copyLabels?: Partial<CopyFieldLabels> | undefined;
}

export type AccessListLinkProps = Omit<
  PartProps<"div">,
  keyof AccessListLinkOwnProps | "children"
> &
  AccessListLinkOwnProps;

type Change = Partial<Pick<AccessLink, "right" | "password">>;

/** The link to the thing: who gets in with it, and the address to copy. */
export const AccessListLink = forwardRef<HTMLDivElement, AccessListLinkProps>(
  function AccessListLink(
    {
      link,
      rights,
      onLinkChange,
      size = "md",
      locale: givenLocale,
      timeZone: givenZone,
      now: givenNow,
      labels,
      copyLabels,
      className,
      ...props
    },
    ref,
  ) {
    const words = { ...accessListLabels, ...labels };
    const settings = { locale: givenLocale, timeZone: givenZone, now: givenNow };
    const { locale, timeZone, now } = useDateSettings(settings);
    const today = useToday({ timeZone, now });
    const { announce, region } = useAnnounce();
    /** What was chosen and stands nowhere yet but here. */
    const [change, setChange] = useState<{ to: Change; was: AccessLink } | null>(null);
    // The latest change counts, and a late answer to an older one says nothing.
    const action = useAsyncAction(
      (_, next: AccessLink) =>
        runOrRefuse(() => {
          const answer = onLinkChange?.(next);
          // Without a promise nobody knows whether the app has taken it: the link says so.
          if (!isPromise(answer)) setChange(null);
          return answer;
        }),
      { overlap: "replace" },
    );
    const counts = change !== null && (action.pending || change.was === link);
    const shown = counts ? { ...link, ...change.to } : link;
    const isOpen = link.right !== null;
    const root = useRef<HTMLDivElement>(null);
    const merged = useMergedRefs(root, ref);
    /** The right that was asked for and isn't said yet. */
    const unsaid = useRef<string | null | undefined>(undefined);

    const alter = async (to: Change) => {
      // The one before may still be on its way, and this one takes its place.
      const all = { ...(counts ? change.to : {}), ...to };
      if (to.right !== undefined) unsaid.current = to.right;
      setChange({ to: all, was: link });
      const result = await action.run({ ...link, ...all });
      if (result.ok || result.reason !== "failed") return;
      unsaid.current = undefined;
      setChange(null);
    };

    const nameOf = (right: string | null) =>
      right === null ? words.linkOff : (rights.find((each) => each.id === right)?.label ?? right);
    useEffect(() => {
      if (action.pending || unsaid.current === undefined || unsaid.current !== shown.right) return;
      unsaid.current = undefined;
      announce(words.changed(words.link, nameOf(shown.right)));
    });

    // A link that is closed from outside takes the address and the switch with it.
    useFocusHandover(
      root,
      `${isOpen} ${!onLinkChange}`,
      () => root.current?.querySelector<HTMLElement>("[role=combobox], input") ?? root.current,
    );
    // What was refused is no longer news once the link is another.
    const { reset } = action;
    // biome-ignore lint/correctness/useExhaustiveDependencies: it runs when the link changes
    useEffect(() => reset(), [reset, link.right, link.password]);

    return usePart(
      "div",
      "access-list-link",
      cn(
        "flex w-full min-w-0 flex-col items-start gap-2 rounded-sm wrap-anywhere focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        accessSizes[size],
      ),
      {
        className,
        "aria-busy": action.pending || undefined,
        tabIndex: -1,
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
                  value={shown.right ?? ""}
                  rights={rights}
                  size={size}
                  onChange={(right) => alter({ right: right || null })}
                />
              ) : (
                <span data-slot="access-list-fixed">{nameOf(link.right)}</span>
              )}
              {isOpen && link.until !== undefined && (
                <span
                  data-slot="access-list-detail"
                  className="text-muted-foreground"
                  suppressHydrationWarning
                >
                  {accessDay(link.until, { locale, timeZone, today }, words)}
                </span>
              )}
              {action.pending && <Spinner label={words.saving} className="text-muted-foreground" />}
            </div>
            {isOpen && (
              <>
                <CopyField size={size} label={words.address} labels={copyLabels} value={link.url} />
                {onLinkChange ? (
                  <Field>
                    <FieldLabel className="font-normal">
                      <Switch
                        checked={shown.password ?? false}
                        onCheckedChange={(password) => alter({ password })}
                      />
                      {words.password}
                    </FieldLabel>
                  </Field>
                ) : (
                  link.password && <p data-slot="access-list-detail">{words.password}</p>
                )}
              </>
            )}
            {action.error !== null && (
              <p data-slot="access-list-failed" role="alert" className="text-destructive">
                {refusalText(action.error, words.failed)}
              </p>
            )}
            {region}
          </>
        ),
      },
      merged as ForwardedRef<HTMLElement>,
      { "data-open": isOpen ? "" : undefined },
    );
  },
);
