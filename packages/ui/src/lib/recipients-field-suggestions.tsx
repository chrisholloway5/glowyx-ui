import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { cn } from "cn";
import type { ReactElement, RefObject } from "react";
import { type AsyncOptions, useAsyncOptions } from "../hooks/use-async-options.js";
import { popupClasses } from "./popup-styles.js";
import type { Recipient } from "./recipients-field-text.js";

const none = { items: [] as Recipient[] };

/** Asks for the people and groups that fit what is typed, and tells the app when that fails. */
export const useRecipientsSuggestions = (
  load:
    | ((request: { query: string; signal: AbortSignal }) => Promise<{ items: Recipient[] }>)
    | undefined,
  onError: ((error: unknown) => void) | undefined,
): AsyncOptions<Recipient> =>
  useAsyncOptions({
    load: async (request) => {
      try {
        return load ? await load(request) : none;
      } catch (error) {
        if (!request.signal.aborted) (onError ?? console.error)(error);
        throw error;
      }
    },
    minLength: 1,
  });

/** The people and groups that a line of a Recipients Field suggests, under its box. */
export function RecipientsSuggestions({
  anchor,
}: {
  /** What it stands under, as wide as this: the whole line, since the box may be short. */
  anchor?: RefObject<Element | null> | undefined;
}): ReactElement {
  return (
    <BaseAutocomplete.Portal>
      <BaseAutocomplete.Positioner
        data-slot="recipients-field-positioner"
        anchor={anchor}
        className={popupClasses.positioner}
        sideOffset={6}
      >
        <BaseAutocomplete.Popup
          data-slot="recipients-field-suggestions"
          className={cn(
            popupClasses.surface,
            "max-h-72 w-(--anchor-width) min-w-60 overflow-y-auto",
          )}
        >
          <BaseAutocomplete.List data-slot="recipients-field-suggestions-list">
            {(one: Recipient) => (
              <BaseAutocomplete.Item
                key={one.address}
                data-slot="recipients-field-suggestions-item"
                value={one}
                className={popupClasses.item}
              >
                <span
                  data-slot="recipients-field-suggestion"
                  className="flex min-w-0 flex-col wrap-anywhere"
                >
                  {/* A `bdi` that is a flex item itself goes to its own side, and not to the list's. */}
                  <span data-slot="recipients-field-suggestion-name">
                    <bdi>{one.name || one.address}</bdi>
                  </span>
                  {one.name && (
                    <span
                      data-slot="recipients-field-suggestion-address"
                      className="text-muted-foreground text-xs"
                    >
                      <span data-slot="recipients-field-comma" className="sr-only">
                        ,{" "}
                      </span>
                      <bdi>{one.address}</bdi>
                    </span>
                  )}
                </span>
              </BaseAutocomplete.Item>
            )}
          </BaseAutocomplete.List>
        </BaseAutocomplete.Popup>
      </BaseAutocomplete.Positioner>
    </BaseAutocomplete.Portal>
  );
}
