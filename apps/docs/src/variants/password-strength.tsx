import { PasswordStrength } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type passwordStrength from "../content/items/password-strength.ts";

const examples = {
  0: "password",
  1: "kitchen",
  2: "blue carpet",
  3: "bowl lamp river",
  4: "correct horse battery staple",
};

export default function PasswordStrengthVariant({
  meter,
  rulesLayout,
  score,
  size,
}: CombinationOf<typeof passwordStrength>) {
  return (
    <PasswordStrength
      value={examples[score]}
      meter={meter}
      rulesLayout={rulesLayout}
      size={size}
      rules={[
        { id: "space", label: "A space", test: (password) => password.includes(" ") },
        { id: "words", label: "Two words", test: (password) => /\w \w/.test(password) },
      ]}
      className={rulesLayout === "two-columns" ? "w-96 max-w-full" : "w-64 max-w-full"}
    />
  );
}
