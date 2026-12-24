import { Field, FieldLabel, InfoTip, InfoTipLabel, Input } from "glowyx-ui";

export default function InfoTipLabelExample() {
  return (
    <Field className="w-full max-w-sm">
      <InfoTipLabel>
        <FieldLabel>Tax number</FieldLabel>
        <InfoTip label="About the tax number">
          Eleven digits, at the top of your last letter from the tax office.
        </InfoTip>
      </InfoTipLabel>
      <Input inputMode="numeric" autoComplete="off" />
    </Field>
  );
}
