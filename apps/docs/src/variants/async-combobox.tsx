"use client";

import { AsyncCombobox, type AsyncOptionsRequest, Field } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/async-combobox.ts";

const towns = ["Bergen", "Berlin", "Lisbon", "Oslo", "Porto"];
const never = () => new Promise<never>(() => {});

/** What the server does in the states of the open list. */
const servers = {
  loading: never,
  empty: async () => ({ items: [] }),
  error: () => Promise.reject(new Error("offline")),
  "loading more": ({ cursor }: AsyncOptionsRequest) =>
    cursor ? never() : Promise.resolve({ items: towns, cursor: "2" }),
};
const answers = async () => ({ items: towns });

/** The states of the list are named in the field and show when it is pressed: an open list hides the page from screen readers. */
export default function AsyncComboboxVariant({
  size,
  variant,
  choice,
  state,
}: CombinationOf<typeof item>) {
  const shared = {
    "aria-label": "Town",
    size,
    variant,
    load: state in servers ? servers[state as keyof typeof servers] : answers,
    placeholder: state in servers ? `Press: ${state}` : "e.g. Bergen",
    readOnly: state === "read-only",
    onError: () => {},
  };
  const isEmpty = state === "default" || state in servers;
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"} className="w-56">
      {choice === "multiple" ? (
        <AsyncCombobox<string, true>
          {...shared}
          multiple
          defaultValue={isEmpty ? [] : ["Bergen", "Lisbon"]}
        />
      ) : (
        <AsyncCombobox<string> {...shared} defaultValue={isEmpty ? null : "Bergen"} />
      )}
    </Field>
  );
}
