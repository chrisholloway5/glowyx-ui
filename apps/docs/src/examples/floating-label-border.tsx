import { FloatingField, Input, Textarea } from "glowyx-ui";

export default function FloatingLabelBorder() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <FloatingField variant="border" name="subject" label="Subject">
        <Input defaultValue="Order 2210" />
      </FloatingField>
      <FloatingField
        variant="border"
        name="message"
        label="Your message"
        description="We answer within one working day."
      >
        <Textarea />
      </FloatingField>
    </div>
  );
}
