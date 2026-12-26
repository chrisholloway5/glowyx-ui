import {
  Field,
  FieldLabel,
  PasswordField,
  PasswordStrength,
  type PasswordStrengthProps,
} from "glowyx-ui";

/** A new password in a box of its own, with something below it that must not move. */
function Boxed({
  width = 400,
  label = "New password",
  defaultValue,
  ...props
}: PasswordStrengthProps & { width?: number; label?: string; defaultValue?: string }) {
  return (
    <form data-testid="box" style={{ width, maxWidth: "100%", fontFamily: "Arial" }}>
      <Field name="password">
        <FieldLabel>{label}</FieldLabel>
        <PasswordField autoComplete="new-password" defaultValue={defaultValue} />
        <PasswordStrength {...props} />
      </Field>
      <button type="reset">Reset</button>
    </form>
  );
}

export const Basic = () => <Boxed />;
export const Prefilled = () => <Boxed defaultValue="password" />;

const rules = [
  { id: "digit", label: "A digit", test: (password: string) => /\d/.test(password) },
  { id: "space", label: "A space", test: (password: string) => password.includes(" ") },
  { id: "capital", label: "A capital", test: (password: string) => /[A-Z]/.test(password) },
];
export const Rules = () => <Boxed minLength={8} rules={rules} rulesLayout="two-columns" />;

const wide = "W".repeat(40);
export const LongWords = () => (
  <Boxed
    label={wide}
    rules={[{ id: "wide", label: wide, test: () => false }]}
    rulesLayout="two-columns"
    labels={{
      hint: wide,
      levels: [wide, wide, wide, wide, wide],
      advice: { common: wide, short: wide },
    }}
  />
);

/** The parent is as wide as what is in it. */
export const InARow = () => (
  <div data-testid="row" style={{ display: "flex", gap: 16 }}>
    <h2>Your account</h2>
    <PasswordStrength value="password" meter="bar" rulesLayout="two-columns" />
  </div>
);
