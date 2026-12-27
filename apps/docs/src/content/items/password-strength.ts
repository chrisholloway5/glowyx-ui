import type {
  PasswordEstimate,
  PasswordPolicy,
  PasswordRuleOptions,
  PasswordStrengthMeterOwnProps,
  PasswordStrengthOwnProps,
  PasswordStrengthRule,
  PasswordStrengthRulesOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const value: PropRow = {
  type: "string",
  description:
    "The password. Not needed in a Field: it is read from the input there, and no state of yours has to hold it.",
};
const labels: PropRow = {
  type: "Partial<PasswordStrengthLabels>",
  description:
    'The words, for another language: name, levels (five of them, from "Very weak" to "Strong"), hint, advice (by weakness), length, met and notMet.',
};
const size: PropRow = {
  type: '"sm" | "md"',
  default: '"md"',
  description: "The size of the text, and bars of 4 or 6px.",
};

const policy: PropDocs<PasswordPolicy> = {
  context: {
    type: "readonly string[]",
    description:
      "Words that make a password weak: the name of its owner, their address, your product.",
  },
  minLength: {
    type: "number",
    default: "15, or 8 with mfa",
    description: "The fewest characters. With 0 there is no such rule.",
  },
  mfa: {
    type: "boolean",
    default: "false",
    description: "Whether a second factor is asked for as well, so that 8 characters do.",
  },
  rules: {
    type: "{ id, label, test }[]",
    description: "Demands beside the length, if a policy has them.",
  },
  estimate: {
    type: "(password, context) => PasswordEstimate | Promise<PasswordEstimate>",
    default: "estimatePassword",
    description:
      "Judges the password. While it takes its time the last answer stays, and one for an earlier password is dropped.",
  },
};

const strength: PropDocs<PasswordStrengthOwnProps> = {
  value,
  ...policy,
  meter: {
    type: '"segments" | "bar" | "none"',
    default: '"segments"',
    description: "Four short bars, one long one, or neither bars nor advice.",
  },
  rulesLayout: {
    type: '"list" | "two-columns" | "none"',
    default: '"list"',
    description: "The rules in a list, in two columns where there is room, or not at all.",
  },
  size,
  labels,
};

const meter: PropDocs<PasswordStrengthMeterOwnProps> = {
  score: {
    type: "0 | 1 | 2 | 3 | 4 | null",
    description: "The level, or null before anything is typed.",
  },
  advice: {
    type: "ReactNode",
    description: "What would make it better. It stands after the level.",
  },
  variant: {
    type: '"segments" | "bar"',
    default: '"segments"',
    description: "Four short bars or one long one.",
  },
  size,
  labels,
};

const { minLength, mfa, rules } = policy;
const list: PropDocs<PasswordStrengthRulesOwnProps> = {
  value,
  minLength,
  mfa,
  rules,
  layout: {
    type: '"list" | "two-columns"',
    default: '"list"',
    description: "One below the other, or two beside each other where they have room.",
  },
  size,
  labels,
};

const rule: PropDocs<PasswordStrengthRule> = {
  id: { type: "string", description: "Tells it from the others." },
  label: { type: "string", description: 'What is demanded, such as "A digit".' },
  test: {
    type: "(password: string) => boolean",
    description: "Whether a password has it.",
  },
};

const ruleOptions: PropDocs<PasswordRuleOptions> = {
  ...policy,
  messages: {
    type: "{ length?, rule?, weak? }",
    description:
      "Functions that write the message, for another language. They get the fewest characters, the broken rule, or the estimate.",
  },
};

const estimate: PropDocs<PasswordEstimate> = {
  score: {
    type: "0 | 1 | 2 | 3 | 4",
    description: "From 0, which is guessed at once, to 4, which nobody guesses.",
  },
  advice: {
    type: "string",
    description: "What would make it better, in one short sentence. Not there with a score of 4.",
  },
  weakness: {
    type: '"short" | "common" | "personal" | "repeat" | "sequence" | "keyboard" | "date"',
    description: "Why it isn't better: for a sentence of your own.",
  },
};

export default {
  kind: "component",
  id: "password-strength",
  title: "Password Strength",
  description: "Shows how good a new password is and what would make it better.",
  category: "feedback",
  keywords: [
    "password meter",
    "sign up",
    "new password",
    "password policy",
    "password rules",
    "zxcvbn",
  ],
  imports: ["Field", "FieldLabel", "PasswordField", "PasswordStrength"],
  usage:
    'export function NewPassword() {\n  return (\n    <Field name="password">\n      <FieldLabel>New password</FieldLabel>\n      <PasswordField autoComplete="new-password" />\n      <PasswordStrength />\n    </Field>\n  );\n}',
  examples: [
    "password-strength-basic",
    "password-strength-validated",
    "password-strength-rules",
    "password-strength-dictionary",
    "password-strength-parts",
  ],
  picture: { type: "varnish and sand" },
  exampleTitles: {
    "password-strength-basic": "Under a new password",
    "password-strength-validated": "A form that wants a fair password",
    "password-strength-rules": "A policy with four rules",
    "password-strength-dictionary": "A dictionary that comes when it is needed",
    "password-strength-parts": "The parts in an order of your own",
  },
  notes: [
    {
      id: "judged",
      title: "What it goes by",
      text: "A capital, a digit and a sign don't make a password strong: `Password1!` is among the first to be tried. So there is one rule, the length, and the level comes from how one would guess: some 200 common words, also written as `p4$$w0rd`, repeats, rows of letters and keys, dates, and the words of `context`. It takes no request and about 3 KB.",
    },
    {
      id: "validate",
      title: "Refusing a weak one",
      text: "The meter only gives advice. `passwordRule(minScore, options)` makes a function for the Field's `validate`, with a message for what is missing. Give both the same `context`, `minLength` and `rules`, so that they say the same. An empty password is left to `required`.",
      code: 'const policy = { minLength: 12, context: ["Ines Duarte", "ines@example.com"] };\n\n<Field name="password" validate={passwordRule(2, policy)}>\n  <FieldLabel>Password</FieldLabel>\n  <PasswordField required autoComplete="new-password" />\n  <FieldError />\n  <PasswordStrength {...policy} />\n</Field>',
    },
    {
      id: "server",
      title: "On your server",
      text: "Check it there again: `passwordRule` and `estimatePassword` run on a server too. Only there you can also look into a list of leaked passwords, which finds more than any estimate.",
      code: "const problem = passwordRule(2, { context: [name, email] })(password);\nif (problem) return { errors: { password: problem } };",
    },
    {
      id: "dictionary",
      title: "With a dictionary",
      text: "`estimate` takes any judge that answers with a score from 0 to 4, now or later. Load a large one when the field gets the focus, so that nobody waits for it who doesn't make up a password. If it can't be loaded, the estimate from here takes its place.",
      code: 'const estimate: PasswordEstimator = async (password, context) => {\n  const { default: zxcvbn } = await import("zxcvbn");\n  const { score, feedback } = zxcvbn(password, [...context]);\n  return { score, advice: feedback.suggestions[0] };\n};\n\n<PasswordField onFocus={() => void import("zxcvbn")} />\n<PasswordStrength estimate={estimate} />',
    },
    {
      id: "private",
      title: "Where the password stays",
      text: "It isn't logged, stored or sent, and stands in no attribute. Leave the input to itself for that, as in the examples: React writes the `value` of an input that you control into the page's markup.",
    },
  ],
  props: [
    {
      component: "PasswordStrength",
      rows: { ...strength, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "PasswordStrengthMeter",
      rows: { ...meter, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "PasswordStrengthRules",
      rows: { ...list, render: renderRow },
      inherits: { ...renderNote("div"), text: "Also takes any ul attribute. More on render in" },
    },
    { component: "PasswordStrengthRule", rows: rule },
    { component: "passwordRule(minScore, options)", rows: ruleOptions },
    { component: "What estimatePassword(password, context) returns", rows: estimate },
  ],
  variants: {
    axes: {
      meter: ["segments", "bar", "none"],
      rulesLayout: ["list", "two-columns", "none"],
      score: [0, 1, 2, 3, 4],
      size: ["sm", "md"],
    },
    except: [
      {
        when: { meter: ["none"], rulesLayout: ["none"] },
        why: "There is nothing left to draw.",
      },
      {
        when: { rulesLayout: ["two-columns"], size: ["sm"] },
        why: "The small size is for a narrow place.",
      },
      {
        when: { meter: ["none"], score: [0, 1, 3] },
        why: "The rules alone know no level.",
      },
    ],
  },
  accessibility:
    'The bars are a meter named "Password strength" with the level in words as its value. The level is announced a second after the typing stops, and only when it has changed. The advice and the rules belong to the description of the input. Each rule says "met" or "not met" in words, and its mark differs in shape and not only in colour. A rule turns red only when somebody leaves the field.',
  motion: "The bars fill and the marks change in 150 ms. With reduced motion they do so at once.",
} as const satisfies Item;
