import { FloatingField, Input } from "glowyx-ui";

export default function FloatingLabelLong() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <FloatingField
        name="contact"
        label="Name and telephone number of somebody we can call in an emergency"
      >
        <Input defaultValue="Tomas, 555 0142" />
      </FloatingField>
      <FloatingField
        name="allergies"
        label="Allergies and medicines that the kitchen should know about"
      >
        <Input />
      </FloatingField>
      <FloatingField name="code" label="Booking code" error="There is no booking with this code.">
        <Input defaultValue="RX-20" />
      </FloatingField>
    </div>
  );
}
