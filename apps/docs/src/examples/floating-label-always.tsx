import { FieldVariantProvider, FloatingField, Input } from "glowyx-ui";

export default function FloatingLabelAlways() {
  return (
    <FieldVariantProvider variant="soft">
      <div className="grid w-full max-w-md gap-4 sm:grid-cols-2">
        <FloatingField name="first" label="First name" labelAlways>
          <Input defaultValue="Ines" autoComplete="given-name" />
        </FloatingField>
        <FloatingField name="last" label="Last name" labelAlways>
          <Input defaultValue="Duarte" autoComplete="family-name" />
        </FloatingField>
        <FloatingField name="company" label="Company" labelAlways className="sm:col-span-2">
          <Input placeholder="Only for an invoice" autoComplete="organization" />
        </FloatingField>
      </div>
    </FieldVariantProvider>
  );
}
