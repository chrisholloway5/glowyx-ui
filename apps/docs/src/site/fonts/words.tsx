"use client";

import { Input, Label } from "glowyx-ui";
import { useEffect, useId, useSyncExternalStore } from "react";
import { useListQuery } from "../list-query";
import { wear } from "../looks";
import { LONGEST } from "./specimens";

/** What is typed on the page of a font or pairing, for the parts of the page that the field isn't in. */
let words = "";
const listeners = new Set<() => void>();

function say(next: string) {
  if (next === words) return;
  words = next;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The visitor's words on this page. Empty until there are some. */
export const useWords = (): string =>
  useSyncExternalStore(
    subscribe,
    () => words,
    () => "",
  );

const NAMES = ["text"] as const;

/** For the one field of such a page: what is typed, kept in the address and told to the whole page. */
export function useTyped(): readonly [typed: string, type: (next: string) => void] {
  const [{ values }, change] = useListQuery(NAMES);
  const typed = (values.text ?? "").slice(0, LONGEST);
  useEffect(() => {
    say(typed.trim());
    return () => say("");
  }, [typed]);
  return [typed, (next) => change({ values: { text: next } })];
}

/** An address that brings the visitor's words along. */
export const withWords = (href: string, text: string): string =>
  text ? `${href}?text=${encodeURIComponent(text)}` : href;

/** The field for the visitor's own words, the same on every page of fonts. */
export function WordsField({
  typed,
  onType,
  own,
}: {
  typed: string;
  onType: (next: string) => void;
  /** What stands there until something is typed. */
  own: string;
}) {
  const id = useId();
  return (
    <>
      <Label htmlFor={id}>Your words</Label>
      <Input
        {...wear("look-words")}
        id={id}
        value={typed}
        onValueChange={onType}
        maxLength={LONGEST}
        placeholder={own}
        autoComplete="off"
        spellCheck={false}
        dir="auto"
      />
    </>
  );
}
