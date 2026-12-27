import type { ScopePickerLabels } from "../components/ui/scope-picker.js";

const named = ({ name, below }: { name: string; below: boolean }) =>
  below ? `${name} and all below` : name;

/** The English words of Scope Picker. */
export const scopePickerWords: ScopePickerLabels = {
  sentence: (include, except, count) =>
    `${include.map(named).join(", ")}${except.length ? `, except ${except.map(({ name }) => name).join(", ")}` : ""}${count ? `: ${count}` : ""}`,
  below: (name) => `all below ${name}`,
  none: "No unit chosen",
  unknown: "Unknown unit",
  expand: (name) => `Show the units below ${name}`,
  more: (name) => `More for ${name}`,
  only: "Only this one",
  all: "This and all below",
  takeOut: "Take out",
  loading: "Loading",
  retry: "Couldn’t load the units. Try again",
};
