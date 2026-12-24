import { CopyButton, Field, FieldDescription, FieldLabel, Input } from "glowyx-ui";

const link = "https://example.com/reports/spring?view=team";

export default function CopyButtonInAField() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Link to this report</FieldLabel>
      <div className="relative">
        <Input readOnly value={link} className="pe-11" />
        <CopyButton
          value={link}
          label="Copy the link"
          shape="link"
          size="sm"
          className="absolute end-1 top-1"
        />
      </div>
      <FieldDescription>Everybody in your team can open it.</FieldDescription>
    </Field>
  );
}
