import { Checkbox, Label } from "glowyx-ui";

export default function CheckboxTerms() {
  return (
    <Label className="items-start">
      {/* On a phone the sentence takes two lines: the box stays on the first. */}
      <Checkbox name="terms" className="mt-px" />
      {/* A label lays out its children in a row: the span keeps the sentence and its links in one. */}
      <span>
        I agree to the{" "}
        <a href="#terms" className="underline underline-offset-4">
          Terms of Service
        </a>{" "}
        and the{" "}
        <a href="#privacy" className="underline underline-offset-4">
          Privacy Policy
        </a>
      </span>
    </Label>
  );
}
