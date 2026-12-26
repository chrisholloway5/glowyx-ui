"use client";

import {
  Field,
  FieldDescription,
  FieldLabel,
  type PasswordEstimator,
  PasswordField,
  PasswordStrength,
} from "glowyx-ui";

let dictionary: Promise<Set<string>> | undefined;

/** Stands in for `import("zxcvbn")`, or another large list: it comes once, and only if somebody needs it. */
function load() {
  dictionary ??= new Promise((resolve) => {
    setTimeout(() => resolve(new Set(["workshop", "carpenter", "varnish", "sandpaper"])), 800);
  });
  return dictionary;
}

const estimate: PasswordEstimator = async (password) => {
  const known = await load();
  const words = password.toLowerCase().split(/[^a-z]+/);
  if (words.some((word) => known.has(word))) {
    return { score: 1, advice: "Leave out words of the trade." };
  }
  return { score: password.length < 15 ? 2 : 4 };
};

export default function PasswordStrengthDictionary() {
  return (
    <Field name="new-password" className="w-full max-w-sm">
      <FieldLabel>New password</FieldLabel>
      <PasswordField autoComplete="new-password" onFocus={() => void load()} />
      <PasswordStrength estimate={estimate} meter="bar" rulesLayout="none" />
      <FieldDescription>Try "varnish and sandpaper".</FieldDescription>
    </Field>
  );
}
